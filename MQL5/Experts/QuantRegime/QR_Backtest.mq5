// SPDX-License-Identifier: MIT
#property copyright "QuantRegime contributors"
#property version   "1.00"
#property description "QuantRegime Backtest | Strategy Tester only | SMA crossover example"
#property strict
#include <Trade/Trade.mqh>
#include <QuantRegime/Signal.mqh>
#include <QuantRegime/TesterExport.mqh>

enum QRSide { QR_BOTH=0, QR_BUY_ONLY=1, QR_SELL_ONLY=2 };
input group "01 | Sinal de exemplo / Example signal"
input int    InpFast=10;            // 01.1 SMA curta / Fast SMA
input int    InpSlow=30;            // 01.2 SMA longa / Slow SMA
input QRSide InpSide=QR_BOTH;       // 01.3 Direcao / Direction
input group "02 | Simulacao / Simulation"
input double InpVolume=0.0;         // 02.1 Lotes / Lots (0 = symbol minimum)
input int    InpSLTicks=250;        // 02.2 SL (ticks)
input int    InpTPTicks=500;        // 02.3 TP (ticks)
input int    InpMaxSpread=0;        // 02.4 Spread max (ticks, 0 = off)
input group "03 | Relatorio / Report"
input bool   InpExport=true;        // 03.1 Exportar / Export local CSV
input uint   InpRun=1;              // 03.2 Numero do teste / Run number

CTrade qr_trade;
MqlRates qr_bars[];
datetime qr_last_bar=0;
double qr_tick=0.0,qr_lots=0.0;
int qr_skipped=0,qr_failed=0;

int OnInit()
{
   if(!MQLInfoInteger(MQL_TESTER))
   {
      Print("QuantRegime: use the Strategy Tester (Ctrl+R) only.");
      return INIT_FAILED;
   }
   if(InpFast<1 || InpSlow<=InpFast || InpSlow>10000 || InpSLTicks<=0 ||
      InpTPTicks<=0 || InpVolume<0 || InpMaxSpread<0) return INIT_PARAMETERS_INCORRECT;
   qr_tick=SymbolInfoDouble(_Symbol,SYMBOL_TRADE_TICK_SIZE);
   const double minimum=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_MIN);
   qr_lots=(InpVolume==0.0 ? minimum : InpVolume);
   if(qr_tick<=0.0 || !QRValidVolume(qr_lots,minimum,SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_MAX),
                                    SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_STEP)))
   {
      Print("QuantRegime: invalid tick size or lot size for ",_Symbol);
      return INIT_PARAMETERS_INCORRECT;
   }
   if(ArrayResize(qr_bars,InpSlow+1)!=InpSlow+1) return INIT_FAILED;
   qr_trade.SetExpertMagicNumber(260001);
   qr_trade.SetAsyncMode(false);
   if(!qr_trade.SetTypeFillingBySymbol(_Symbol)) return INIT_FAILED;
   return INIT_SUCCEEDED;
}

bool QRDone(const bool sent)
{
   if(sent && qr_trade.ResultRetcode()==TRADE_RETCODE_DONE) return true;
   qr_failed++;
   Print("QuantRegime: execution not complete: ",qr_trade.ResultRetcode()," ",
         qr_trade.ResultRetcodeDescription());
   return false;
}

void OnTick()
{
   if(!MQLInfoInteger(MQL_TESTER)) return;
   const datetime current=iTime(_Symbol,_Period,0);
   if(current<=0 || current==qr_last_bar) return;
   // CopyRates writes oldest first. Shift 1 excludes the forming candle.
   if(CopyRates(_Symbol,_Period,1,InpSlow+1,qr_bars)!=InpSlow+1) return;
   qr_last_bar=current;
   const int signal=QRClosedCross(qr_bars,InpFast,InpSlow);
   if(signal==0) return;
   const bool buy=(signal>0);
   if(PositionSelect(_Symbol))
   {
      if(PositionGetInteger(POSITION_MAGIC)!=260001) return;
      if((PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY)==buy) return;
      if(!QRDone(qr_trade.PositionClose(_Symbol)) || PositionSelect(_Symbol)) return;
   }
   if((buy && InpSide==QR_SELL_ONLY) || (!buy && InpSide==QR_BUY_ONLY)) return;
   MqlTick quote;
   if(!SymbolInfoTick(_Symbol,quote) || quote.ask<quote.bid || quote.bid<=0.0 ||
      (InpMaxSpread>0 && quote.ask-quote.bid>InpMaxSpread*qr_tick+qr_tick*1e-8))
   {
      qr_skipped++;
      return;
   }
   const double price=buy ? quote.ask : quote.bid;
   const double trigger=buy ? quote.bid : quote.ask;
   const double stop=QROutwardPrice(price-signal*qr_tick*InpSLTicks,qr_tick,-signal,_Digits);
   const double target=QROutwardPrice(price+signal*qr_tick*InpTPTicks,qr_tick,signal,_Digits);
   const double gap=SymbolInfoInteger(_Symbol,SYMBOL_TRADE_STOPS_LEVEL)*_Point;
   const double sl_distance=signal*(trigger-stop);
   const double tp_distance=signal*(target-trigger);
   if(stop<=0.0 || target<=0.0 || sl_distance<=0.0 || tp_distance<=0.0 ||
      sl_distance+qr_tick*1e-8<gap || tp_distance+qr_tick*1e-8<gap)
   {
      qr_skipped++;
      return;
   }
   if(buy) QRDone(qr_trade.Buy(qr_lots,_Symbol,price,stop,target,"QR SMA"));
   else    QRDone(qr_trade.Sell(qr_lots,_Symbol,price,stop,target,"QR SMA"));
}

double OnTester()
{
   if(!MQLInfoInteger(MQL_TESTER)) return 0.0;
   const double net=TesterStatistics(STAT_PROFIT);
   if(QRSingleTest())
   {
      PrintFormat("QuantRegime | net %.2f | equity DD %.2f | skipped %d | incomplete requests %d",
                  net,TesterStatistics(STAT_EQUITY_DD),qr_skipped,qr_failed);
      if(InpExport && !QRExportTest(InpRun))
         Print("QuantRegime: no CSV written. Check the Strategy Tester journal.");
   }
   return net;
}

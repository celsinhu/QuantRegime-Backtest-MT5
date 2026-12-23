// SPDX-License-Identifier: MIT
#ifndef QUANTREGIME_TESTER_EXPORT_MQH
#define QUANTREGIME_TESTER_EXPORT_MQH

// Optional adapter for a single, completed MT5 tester run. No account names,
// logins, broker, magic numbers, order comments or input parameters are exported.
bool QRSingleTest()
{
   return MQLInfoInteger(MQL_TESTER)!=0 && MQLInfoInteger(MQL_OPTIMIZATION)==0
          && MQLInfoInteger(MQL_FORWARD)==0;
}

string QRReason(const long why)
{
   if(why==DEAL_REASON_SL) return "SL";
   if(why==DEAL_REASON_TP) return "TP";
   if(why==DEAL_REASON_SO) return "SO";
   if(why==DEAL_REASON_EXPERT) return "EA";
   return "OTHER";
}

// Keep fields safe when opened in a spreadsheet. Never silently rename an asset.
bool QRLabelOK(const string s)
{
   if(StringLen(s)<1 || StringLen(s)>64) return false;
   const string allowed="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._#-+";
   if(StringFind("+-",StringSubstr(s,0,1))>=0) return false;
   for(int i=0; i<StringLen(s); i++)
      if(StringFind(allowed,StringSubstr(s,i,1))<0) return false;
   return true;
}

bool QRWriteDeals(const int file)
{
   const string currency=AccountInfoString(ACCOUNT_CURRENCY);
   if(!QRLabelOK(currency)) return false;
   if(FileWrite(file,"QRBT1",currency,DoubleToString(TesterStatistics(STAT_INITIAL_DEPOSIT),8),
      DoubleToString(TesterStatistics(STAT_PROFIT),8),
      DoubleToString(TesterStatistics(STAT_EQUITY_DD),8),EnumToString(_Period))==0) return false;
   if(FileWrite(file,"time","position","symbol","side","entry","volume","price",
      "profit","commission","swap","fee","reason")==0) return false;
   const int count=HistoryDealsTotal();
   int rows=0;
   for(int i=0; i<count; i++)
   {
      const ulong ticket=HistoryDealGetTicket(i);
      if(ticket==0) return false;
      const long kind=HistoryDealGetInteger(ticket,DEAL_TYPE);
      if(kind!=DEAL_TYPE_BUY && kind!=DEAL_TYPE_SELL) continue;
      const long leg=HistoryDealGetInteger(ticket,DEAL_ENTRY);
      if(leg!=DEAL_ENTRY_IN && leg!=DEAL_ENTRY_OUT && leg!=DEAL_ENTRY_OUT_BY)
      {
         Print("QuantRegime: unsupported deal direction. Split netting reversals before importing.");
         return false;
      }
      const string symbol=HistoryDealGetString(ticket,DEAL_SYMBOL);
      const long position=HistoryDealGetInteger(ticket,DEAL_POSITION_ID);
      if(position<=0 || !QRLabelOK(symbol)) return false;
      const datetime when=(datetime)HistoryDealGetInteger(ticket,DEAL_TIME);
      if(FileWrite(file,TimeToString(when,TIME_DATE|TIME_SECONDS),IntegerToString(position),symbol,
         kind==DEAL_TYPE_BUY ? "BUY" : "SELL",leg==DEAL_ENTRY_IN ? "IN" : "OUT",
         DoubleToString(HistoryDealGetDouble(ticket,DEAL_VOLUME),8),
         DoubleToString(HistoryDealGetDouble(ticket,DEAL_PRICE),8),
         DoubleToString(HistoryDealGetDouble(ticket,DEAL_PROFIT),8),
         DoubleToString(HistoryDealGetDouble(ticket,DEAL_COMMISSION),8),
         DoubleToString(HistoryDealGetDouble(ticket,DEAL_SWAP),8),
         DoubleToString(HistoryDealGetDouble(ticket,DEAL_FEE),8),
         QRReason(HistoryDealGetInteger(ticket,DEAL_REASON)))==0) return false;
      rows++;
   }
   return FileWrite(file,"END",rows)>0;
}

// Call in OnTester. The terminal makes FILE_COMMON available across local MT5
// installations. Use a temporary name so interrupted writes aren't final CSVs.
bool QRExportTest(const uint run_id)
{
   if(!QRSingleTest() || !HistorySelect(0,TimeCurrent())) return false;
   const string base="QuantRegime\\QR_"+IntegerToString(run_id)+"_"+
                     IntegerToString((long)GetTickCount64())+"_"+IntegerToString(ChartID());
   const string tmp=base+".part";
   const string dst=base+".csv";
   ResetLastError();
   const int handle=FileOpen(tmp,FILE_COMMON|FILE_WRITE|FILE_CSV|FILE_ANSI,';',CP_UTF8);
   if(handle==INVALID_HANDLE)
   {
      Print("QuantRegime: cannot open export, error ",GetLastError());
      return false;
   }
   const bool complete=QRWriteDeals(handle);
   FileFlush(handle);
   FileClose(handle);
   if(!complete || !FileMove(tmp,FILE_COMMON,dst,FILE_COMMON))
   {
      Print("QuantRegime: export failed, error ",GetLastError());
      FileDelete(tmp,FILE_COMMON);
      return false;
   }
   Print("QuantRegime CSV: ",TerminalInfoString(TERMINAL_COMMONDATA_PATH),"\\Files\\",dst);
   return true;
}

#endif

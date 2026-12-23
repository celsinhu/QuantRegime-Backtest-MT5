// SPDX-License-Identifier: MIT
// Stand-ins for the calls used by the EA. Built only through native.py.
#include <cassert>
#include <cmath>
#include <iostream>
#include <sstream>
#include <iomanip>
#include <string>
#include <vector>
#include <algorithm>
using std::string;
using datetime=long;
using uint=unsigned int;
using ulong=unsigned long;
struct MqlRates { double close; };
struct MqlTick { double bid=100.00,ask=100.25; };
enum { MQL_TESTER,MQL_OPTIMIZATION,MQL_FORWARD,DEAL_REASON_SL,DEAL_REASON_TP,DEAL_REASON_SO,
  DEAL_REASON_EXPERT,ACCOUNT_CURRENCY,STAT_INITIAL_DEPOSIT,STAT_PROFIT,STAT_EQUITY_DD,
  DEAL_TYPE,DEAL_TYPE_BUY,DEAL_TYPE_SELL,DEAL_ENTRY,DEAL_ENTRY_IN,DEAL_ENTRY_OUT,DEAL_ENTRY_OUT_BY,
  DEAL_SYMBOL,DEAL_POSITION_ID,DEAL_TIME,DEAL_VOLUME,DEAL_PRICE,DEAL_PROFIT,DEAL_COMMISSION,
  DEAL_SWAP,DEAL_FEE,DEAL_REASON,TIME_DATE,TIME_SECONDS,FILE_COMMON,FILE_WRITE,FILE_CSV,FILE_ANSI,
  CP_UTF8,TERMINAL_COMMONDATA_PATH,SYMBOL_TRADE_TICK_SIZE,SYMBOL_VOLUME_MIN,SYMBOL_VOLUME_MAX,
  SYMBOL_VOLUME_STEP,SYMBOL_TRADE_STOPS_LEVEL,POSITION_TYPE,POSITION_TYPE_BUY,POSITION_TYPE_SELL,
  POSITION_MAGIC,TRADE_RETCODE_DONE,INIT_FAILED,INIT_PARAMETERS_INCORRECT,INIT_SUCCEEDED };
const int INVALID_HANDLE=-1,_Digits=2,_Period=5;
const double _Point=.01;
const string _Symbol="TEST";
double MathMax(double a,double b){return std::max(a,b);}
double MathAbs(double v){return std::abs(v);}
double MathRound(double v){return std::round(v);}
double MathFloor(double v){return std::floor(v);}
double MathCeil(double v){return std::ceil(v);}
double NormalizeDouble(double v,int d){return std::round(v*std::pow(10,d))/std::pow(10,d);}
int ArraySize(const std::vector<MqlRates>& a){return (int)a.size();}
int ArrayResize(std::vector<MqlRates>& a,int n){a.resize(n);return n;}
bool testing=false,opt=false,fwd=false,history=true,opened=false;
long now=1000,position_type=0,stops=0,magic=260001;
int calls=0,closes=0,opens=0,signal_dir=1,retcode=TRADE_RETCODE_DONE;
double spread=.25,lastSL=0,lastTP=0;
int MQLInfoInteger(int p){return p==MQL_TESTER?testing:p==MQL_FORWARD?fwd:opt;}
double SymbolInfoDouble(string,int prop){
  if(prop==SYMBOL_TRADE_TICK_SIZE) return .25;
  if(prop==SYMBOL_VOLUME_MAX) return 10;
  return .01;
}
long SymbolInfoInteger(string,int){return stops;}
bool SymbolInfoTick(string,MqlTick& q){q.ask=q.bid+spread;return true;}
bool PositionSelect(string){return opened;}
long PositionGetInteger(int k){return k==POSITION_MAGIC?magic:position_type;}
datetime iTime(string,int,int){return now;}
int CopyRates(string,int,int shift,int n,std::vector<MqlRates>& bars){
  assert(shift==1); calls++;
  if(!history)return -1;
  for(auto& x:bars)x.close=100;
  bars.back().close+=signal_dir;
  return n;
}
struct CTrade {
  void SetExpertMagicNumber(int){}
  void SetAsyncMode(bool b){assert(!b);}
  bool SetTypeFillingBySymbol(string){return true;}
  bool PositionClose(string){closes++; if(retcode==TRADE_RETCODE_DONE)opened=false;return true;}
  bool Buy(double v,string,double price,double sl,double tp,string){
    assert(v==.01&&price==100+spread);opens++;position_type=POSITION_TYPE_BUY;lastSL=sl;lastTP=tp;
    return opened=true;
  }
  bool Sell(double v,string,double price,double sl,double tp,string){
    assert(v==.01&&price==100);opens++;position_type=POSITION_TYPE_SELL;lastSL=sl;lastTP=tp;
    return opened=true;
  }
  int ResultRetcode(){return retcode;}
  string ResultRetcodeDescription(){return "";}
};
template<typename... T> void Print(T...){}
template<typename... T> void PrintFormat(T...){}
int StringLen(string s){return (int)s.size();}
int StringFind(string s,string x){return s.find(x)==string::npos?-1:(int)s.find(x);}
string StringSubstr(string s,int i,int n){return s.substr(i,n);}
string IntegerToString(long x){return std::to_string(x);}
string DoubleToString(double x,int n){std::ostringstream o;o<<std::fixed<<std::setprecision(n)<<x;return o.str();}
string AccountInfoString(int){return "USD";}
string EnumToString(int){return "PERIOD_M5";}
double TesterStatistics(int k){return k==STAT_INITIAL_DEPOSIT?1000:k==STAT_PROFIT?4.5:5;}
string TimeToString(datetime t,int){return t==1?"2025.02.03 10:15:00":"2025.02.03 11:45:00";}
long TimeCurrent(){return now;}
bool HistorySelect(long,long){return true;}
int HistoryDealsTotal(){return 2;}
ulong HistoryDealGetTicket(int i){return i+1;}
long HistoryDealGetInteger(ulong ticket,int prop){
  if(prop==DEAL_TYPE)return ticket==1?DEAL_TYPE_BUY:DEAL_TYPE_SELL;
  if(prop==DEAL_ENTRY)return ticket==1?DEAL_ENTRY_IN:DEAL_ENTRY_OUT;
  if(prop==DEAL_TIME)return (long)ticket;
  if(prop==DEAL_REASON)return ticket==1?DEAL_REASON_EXPERT:DEAL_REASON_TP;
  return 42;
}
string HistoryDealGetString(ulong,int){return "TEST";}
double HistoryDealGetDouble(ulong t,int p){
  if(p==DEAL_VOLUME)return .1;
  if(p==DEAL_PRICE)return t==1?100:100.5;
  if(p==DEAL_PROFIT&&t==2)return 5;
  return p==DEAL_COMMISSION?-.25:0;
}
long GetTickCount64(){return 12;}
long ChartID(){return 9;}
void ResetLastError(){}
int GetLastError(){return 0;}
string TerminalInfoString(int){return "";}
int FileOpen(string,int,char,int){return 1;}
template<typename T,typename... Rest> int FileWrite(int,T v,Rest... args){
  std::cout<<v;((std::cout<<';'<<args),...);std::cout<<'\n';return 1;
}
void FileFlush(int){}
void FileClose(int){}
bool FileMove(string,int,string,int){return true;}
bool FileDelete(string,int){return true;}
// INSERT MQL
int main(){
  assert(OnInit()==INIT_FAILED);OnTick();assert(!calls&&!opens&&!QRExportTest(1));
  testing=true;InpFast=2;InpSlow=2;assert(OnInit()==INIT_PARAMETERS_INCORRECT);
  InpSlow=3;InpVolume=.015;assert(OnInit()==INIT_PARAMETERS_INCORRECT);
  InpVolume=0;InpSLTicks=4;InpTPTicks=8;assert(OnInit()==INIT_SUCCEEDED);
  assert(!QRLabelOK("=2+3")&&QRLabelOK("ASSET.x"));
  assert(QROutwardPrice(101.12,.25,1,2)==101.25&&QROutwardPrice(101.12,.25,-1,2)==101);
  assert(QRClosedCross({{1},{2},{3},{4}},2,3)==0);
  assert(QRClosedCross({{1},{1},{1},{1}},2,3)==0);
  assert(QRClosedCross({{1},{1},{1}},2,3)==0);
  history=false;OnTick();assert(!opens);
  history=true;OnTick();OnTick();assert(opens==1&&calls==2&&lastSL==99.25&&lastTP==102.25);
  now++;OnTick();assert(opens==1&&!closes);
  signal_dir=-1;magic=1;now++;OnTick();assert(!closes);
  magic=260001;retcode=0;now++;OnTick();assert(qr_failed==1&&opened&&opens==1);
  retcode=TRADE_RETCODE_DONE;now++;OnTick();assert(opens==2&&closes==2&&lastSL==101&&lastTP==98);
  InpSide=QR_SELL_ONLY;signal_dir=1;now++;OnTick();assert(opens==2&&closes==3&&!opened);
  InpSide=QR_BOTH;stops=100;now++;OnTick();assert(!opened&&qr_skipped==1);
  stops=0;spread=.5;InpMaxSpread=1;now++;OnTick();assert(!opened&&qr_skipped==2);
  opt=true;assert(!QRExportTest(1));opt=false;fwd=true;assert(!QRExportTest(1));fwd=false;
  assert(OnTester()==4.5);
}

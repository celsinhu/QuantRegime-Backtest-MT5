// SPDX-License-Identifier: MIT
#property version "1.00"
#property strict
#include <QuantRegime/Signal.mqh>
#include <QuantRegime/TesterExport.mqh>

int failures=0;
void Check(const bool ok,const string name)
{
   if(ok) return;
   Print("FAIL ",name);
   failures++;
}
void OnStart()
{
   MqlRates bars[4];
   for(int i=0;i<4;i++) bars[i].close=100.0;
   Check(QRClosedCross(bars,2,3)==0,"flat");
   bars[3].close=101.0;
   Check(QRClosedCross(bars,2,3)==1,"cross up");
   bars[3].close=99.0;
   Check(QRClosedCross(bars,2,3)==-1,"cross down");
   Check(QRClosedCross(bars,2,4)==0,"short history");
   Check(QRClosedCross(bars,3,2)==0,"bad periods");
   Check(QROutwardPrice(101.11,0.25,1,2)==101.25,"tick up");
   Check(QROutwardPrice(101.11,0.25,-1,2)==101.0,"tick down");
   Check(QRValidVolume(0.03,0.01,1.0,0.01),"lots");
   Check(!QRValidVolume(0.035,0.01,1.0,0.01),"bad lots");
   Check(!QRSingleTest(),"outside tester");
   Check(!QRLabelOK("=1+2") && QRLabelOK("TEST.a"),"safe symbol");
   PrintFormat("QuantRegime | 11 checks | failures=%d",failures);
}

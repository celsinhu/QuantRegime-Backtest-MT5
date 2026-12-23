// SPDX-License-Identifier: MIT
#ifndef QUANTREGIME_SIGNAL_MQH
#define QUANTREGIME_SIGNAL_MQH

// Price-only example. Input must be chronological and contain only closed bars.
// Returns +1 for an upward cross, -1 for a downward cross, 0 otherwise.
int QRClosedCross(const MqlRates &bars[], const int fast, const int slow)
{
   const int size=ArraySize(bars);
   if(fast<1 || slow<=fast || size<=slow) return 0;
   double sum_fast=0.0, sum_slow=0.0;
   for(int j=1; j<=slow; j++)
   {
      const double x=bars[size-j].close;
      sum_slow+=x;
      if(j<=fast) sum_fast+=x;
   }
   const double latest=bars[size-1].close;
   const double previous_fast=sum_fast-latest+bars[size-fast-1].close;
   const double previous_slow=sum_slow-latest+bars[size-slow-1].close;
   // Cross multiplication avoids two divisions per comparison.
   const double before=previous_fast*slow-previous_slow*fast;
   const double now=sum_fast*slow-sum_slow*fast;
   const double tolerance=1.0e-12*MathMax(1.0,MathAbs(sum_slow)*fast);
   if(before<=tolerance && now>tolerance) return 1;
   if(before>=-tolerance && now<-tolerance) return -1;
   return 0;
}

// Round away from the entry, including on instruments where tick size != point.
double QROutwardPrice(const double level,const double tick,const int direction,const int digits)
{
   if(tick<=0.0 || direction==0) return 0.0;
   const double units=level/tick;
   const double rounded=(direction>0 ? MathCeil(units-1e-8) : MathFloor(units+1e-8));
   return NormalizeDouble(rounded*tick,digits);
}

bool QRValidVolume(const double lots,const double minimum,const double maximum,const double step)
{
   if(step<=0.0 || lots<=0.0 || lots<minimum-1e-10 || lots>maximum+1e-10) return false;
   const double units=lots/step;
   return MathAbs(units-MathRound(units))<1e-7;
}

#endif

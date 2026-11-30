variant <- list(q=29500,g=8,c=21180,s=8,p=35500,r=15,tax=25,k1=188411.4,k2=72818.6,a=33.3,L=3,T=10,extended=FALSE,service=0,price=0,decline=0,wc=0,salvage=0)
capital <- function(annual=1800,days=360,current=12,prep=2,safety=6,target=8,daily=5,cycle=10,factor=.5,sales=18000,assets=3000,after=54,dio=35,dso=25,dpo=20,oa=4000,ko=2000,inventory=1000,cash=350,securities=150){
 stopifnot(all(is.finite(unlist(as.list(environment())))), all(unlist(as.list(environment()))>=0), factor<=1,days>0,assets>0,sales>0,after>0)
 use <- annual/days
 norm <- current+prep+safety
 duration <- days*assets/sales
 ratio <- function(v) if(ko>0) v/ko else NA_real_
 c(use=use,norm=norm,stock=use*norm,optimized=use*(target+prep+safety),saved=use*(current-target),wip=daily*cycle*factor,turn=sales/assets,duration=duration,fixed=assets/sales,released=sales/days*(duration-after),newAssets=sales/days*after,newTurn=days/after,ccc=dio+dso-dpo,net=oa-ko,currentRatio=ratio(oa),quick=ratio(oa-inventory),absolute=ratio(cash+securities))
}
irr <- function(cf){
 signs <- sign(cf[cf!=0])
 if(sum(diff(signs)!=0)!=1) return(NA_real_)
 f <- function(r) sum(cf/(1+r)^(seq_along(cf)-1))
 lo <- -.999999
 hi <- 1
 while(sign(f(lo))==sign(f(hi)) && hi<1e12) hi <- 2*hi+1
 if(sign(f(lo))==sign(f(hi))) return(NA_real_)
 100*uniroot(f,c(lo,hi),tol=1e-12)$root
}
project <- function(x=variant) with(x,{
 stopifnot(all(is.finite(unlist(x))),all(unlist(x[names(x)!="price"])>=0),price > -100,max(s,tax,a,decline)<=100,L==floor(L),T<=30,T>=2,T==floor(T),r>=0,L>=1)
 t <- seq_len(T)
 baseQ <- q*(if(extended) 1-decline/100 else 1)^t
 price_t <- p*(if(extended) 1+price/100 else 1)^t
 base <- (price_t-c)*baseQ/1000
 q <- q*(1+g/100)^t
 c <- c*(1-s/100)^t
 profit <- (price_t-c)*q/1000
 amort <- function(amount,age) ifelse(age>=0 & age<L,amount*(if(extended) pmin(a/100,pmax(0,1-age*a/100)) else a/100),0)
 a1 <- amort(k1,t-1)
 a2 <- amort(k2,t-2)
 k <- c(k1,k2,rep(0,T-2))
 net <- (profit-base-(if(extended) service+a1+a2 else 0))*(1-tax/100)
 cf <- net+a1+a2-k+(if(extended) -wc+ifelse(t==T,salvage,0) else 0)
 discount <- (1+r/100)^(1-t)
 dcf <- cf*discount
 cumulative <- cumsum(dcf)
 pvK <- sum(k*discount)
 pay <- NA_real_
 for(i in t) if(cumulative[i]>=0 && (if(i==1) k[i]>0 else cumulative[i-1]<0)){pay <- if(i==1) 1 else i-1-cumulative[i-1]/dcf[i];break}
 list(rows=data.frame(t,q,baseQ,c,profit,base,net,a1,a2,k,cf,discount,dcf,cumulative),npv=sum(dcf),pi=if(pvK>0) 1+sum(dcf)/pvK else NA_real_,irr=irr(cf),payback=pay)
})

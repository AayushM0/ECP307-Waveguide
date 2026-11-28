#include <iostream>
#include <iomanip>
#include <vector>
#include <string>
#include <cmath>
#include <limits>
#include <cstdlib>
#include <algorithm>
#include <cctype>
#include <unordered_map>
using namespace std;
const double C0=299792458.0;
const double ETA=376.730313;
const double PI=acos(-1.0);
const double TOL=1e3;
const double NEAR=1e-3;
enum class MT{TE,TM};
enum class ST{PROP,EVAN,CUT};
struct Mode{
    MT t;
    int m,n;
    string lb;
    double fc,s,beta,lg,vp,vg,z,alpha;
    ST st;
};
double a,b,f;
int M,N;
vector<Mode> ms;
vector<double> X,Y;
unordered_map<long long,int> pos;
void flush(){
    cin.clear();
    cin.ignore(numeric_limits<streamsize>::max(),'\n');
}
double rd(string p){
    double x;
    while(true){
        cout<<p;
        if(cin>>x&&x>0)return x;
        if(cin.eof()){cout<<"\nInput ended\n";exit(1);}
        cout<<"Invalid input, enter a positive number\n";
        flush();
    }
}
int ri(string p){
    int x;
    while(true){
        cout<<p;
        if(cin>>x&&x>=0)return x;
        if(cin.eof()){cout<<"\nInput ended\n";exit(1);}
        cout<<"Invalid input, enter a whole number >= 0\n";
        flush();
    }
}
void input(){
    a=rd("Broad dimension a (mm): ")*1e-3;
    b=rd("Narrow dimension b (mm): ")*1e-3;
    f=rd("Operating frequency f (GHz): ")*1e9;
    M=ri("Maximum m index (m_max): ");
    N=ri("Maximum n index (n_max): ");
    while(M==0&&N==0){
        cout<<"m_max and n_max cannot both be 0, no mode exists\n";
        M=ri("Maximum m index (m_max): ");
        N=ri("Maximum n index (n_max): ");
    }
    if(b>a)cout<<"Warning: b > a, so a is not the broad wall. The dominant mode will be TE01, not TE10\n";
    if(a==b)cout<<"Warning: a = b (square guide), TE10 and TE01 will be degenerate\n";
}
void line(char c,int w){
    cout<<string(w,c)<<"\n";
}
string lbl(MT t,int m,int n){
    string s=(t==MT::TE?"TE":"TM");
    if(m<10&&n<10)return s+to_string(m)+to_string(n);
    return s+"("+to_string(m)+","+to_string(n)+")";
}
Mode mk(MT t,int m,int n){
    Mode x;
    x.t=t;
    x.m=m;
    x.n=n;
    x.lb=lbl(t,m,n);
    x.fc=x.s=x.beta=x.lg=x.vp=x.vg=x.z=x.alpha=0;
    x.st=ST::EVAN;
    return x;
}
void gen(){
    X.assign(M+1,0);
    Y.assign(N+1,0);
    for(int i=0;i<=M;++i)X[i]=(i/a)*(i/a);
    for(int j=0;j<=N;++j)Y[j]=(j/b)*(j/b);
    for(int i=0;i<=M;++i){
        for(int j=0;j<=N;++j){
            if(i==0&&j==0)continue;
            ms.push_back(mk(MT::TE,i,j));
            if(i>=1&&j>=1)ms.push_back(mk(MT::TM,i,j));
        }
    }
}
void partA(){
    gen();
    vector<string> te,tm;
    for(int i=0;i<(int)ms.size();++i){
        if(ms[i].t==MT::TE)te.push_back(ms[i].lb);
        else tm.push_back(ms[i].lb);
    }
    line('=',72);
    cout<<"PART A: VALID TE AND TM MODES\n";
    line('=',72);
    cout<<"TE rule: m, n >= 0, not both 0 | TM rule: m >= 1 and n >= 1\n";
    cout<<"TE modes ("<<te.size()<<"):";
    for(int i=0;i<(int)te.size();++i)cout<<(i%10==0?"\n  ":" ")<<te[i];
    cout<<"\nTM modes ("<<tm.size()<<"):";
    if(tm.empty())cout<<"\n  none (TM needs m_max >= 1 and n_max >= 1)";
    for(int i=0;i<(int)tm.size();++i)cout<<(i%10==0?"\n  ":" ")<<tm[i];
    cout<<"\nTotal modes: "<<ms.size()<<"\n";
    int ete=(M+1)*(N+1)-1,etm=M*N;
    bool ok=((int)te.size()==ete&&(int)tm.size()==etm);
    cout<<"Count check: TE = (M+1)(N+1)-1 = "<<ete<<", TM = M*N = "<<etm<<" -> "<<(ok?"OK":"MISMATCH")<<"\n";
}
void cutoff(){
    for(int i=0;i<(int)ms.size();++i)ms[i].fc=C0/2*sqrt(X[ms[i].m]+Y[ms[i].n]);
}
void mrg(int l,int r,vector<Mode>&tmp){
    if(r-l<=1)return;
    int md=(l+r)/2;
    mrg(l,md,tmp);
    mrg(md,r,tmp);
    int i=l,j=md,k=l;
    while(i<md&&j<r){
        if(ms[j].fc<ms[i].fc)tmp[k++]=ms[j++];
        else tmp[k++]=ms[i++];
    }
    while(i<md)tmp[k++]=ms[i++];
    while(j<r)tmp[k++]=ms[j++];
    for(int x=l;x<r;++x)ms[x]=tmp[x];
}
void msort(){
    vector<Mode> tmp(ms.size());
    mrg(0,ms.size(),tmp);
}
vector<vector<int>> groups(double rel,double ab){
    vector<vector<int>> g;
    int n=ms.size(),i=0;
    while(i<n){
        double tl=max(ab,rel*ms[i].fc);
        int j=i+1;
        while(j<n&&ms[j].fc-ms[i].fc<=tl)++j;
        if(j-i>1&&(rel==0||ms[j-1].fc-ms[i].fc>TOL)){
            vector<int> v;
            for(int k=i;k<j;++k)v.push_back(k);
            g.push_back(v);
        }
        i=j;
    }
    return g;
}
void showGroups(vector<vector<int>>&g,bool nr){
    if(g.empty())cout<<"  none\n";
    for(int i=0;i<(int)g.size();++i){
        cout<<"  fc = "<<setprecision(3)<<ms[g[i][0]].fc*1e-9<<" GHz :";
        for(int j=0;j<(int)g[i].size();++j){
            cout<<(j?", ":" ")<<ms[g[i][j]].lb;
            if(nr)cout<<" ("<<setprecision(4)<<ms[g[i][j]].fc*1e-9<<")";
        }
        cout<<"\n";
    }
}
void partB(){
    cutoff();
    msort();
    line('=',72);
    cout<<"PART B: CUTOFF FREQUENCIES, SORTED ASCENDING\n";
    line('=',72);
    cout<<"fc = (c/2) * sqrt((m/a)^2 + (n/b)^2)\n";
    cout<<setw(4)<<"#"<<setw(11)<<"Mode"<<setw(5)<<"m"<<setw(5)<<"n"<<setw(14)<<"fc (GHz)"<<setw(16)<<"lambda_c (mm)"<<"\n";
    line('-',55);
    for(int i=0;i<(int)ms.size();++i){
        cout<<setw(4)<<i+1<<setw(11)<<ms[i].lb<<setw(5)<<ms[i].m<<setw(5)<<ms[i].n;
        cout<<setw(14)<<setprecision(3)<<ms[i].fc*1e-9<<setw(16)<<C0/ms[i].fc*1e3<<"\n";
    }
    cout<<"\nSorting algorithm: hand-written merge sort on fc\n";
    cout<<"  Time O(N log N) in best, average and worst case: log N levels of halving,\n";
    cout<<"  each level merges N records. Extra space O(N) for the merge buffer.\n";
    cout<<"  Stable: equal fc keep generation order, so TE11 always comes before TM11.\n";
    cout<<"  (std::sort is introsort, O(N log N) but unstable, so it is not used.)\n";
    line('-',72);
    bool uq=(ms.size()==1||ms[1].fc-ms[0].fc>TOL);
    if(uq)cout<<"Dominant mode: "<<ms[0].lb<<", fc = "<<ms[0].fc*1e-9<<" GHz\n";
    else{
        cout<<"No unique dominant mode, lowest cutoff is shared by:";
        for(int i=0;i<(int)ms.size()&&ms[i].fc-ms[0].fc<=TOL;++i)cout<<" "<<ms[i].lb;
        cout<<" at fc = "<<ms[0].fc*1e-9<<" GHz\n";
    }
    int k=min(5,(int)ms.size());
    cout<<"\nFirst "<<k<<" modes in ascending order of cutoff:\n";
    for(int i=0;i<k;++i)cout<<"  "<<i+1<<". "<<setw(9)<<left<<ms[i].lb<<right<<setw(10)<<ms[i].fc*1e-9<<" GHz\n";
    vector<vector<int>> eg=groups(0,TOL),ng=groups(NEAR,0);
    cout<<"\nDegenerate modes, identical fc (|diff| <= 1e-6 GHz):\n";
    showGroups(eg,false);
    cout<<"Nearly degenerate modes, fc within 0.1% of each other:\n";
    showGroups(ng,true);
}
int lowb(double x){
    int l=0,r=ms.size();
    while(l<r){
        int md=(l+r)/2;
        if(ms[md].fc<x)l=md+1;
        else r=md;
    }
    return l;
}
int upb(double x){
    int l=0,r=ms.size();
    while(l<r){
        int md=(l+r)/2;
        if(ms[md].fc<=x)l=md+1;
        else r=md;
    }
    return l;
}
int npr(double fr){
    return lowb(fr*(1-1e-9));
}
void prop(double fq){
    double k=2*PI*fq/C0,lam=C0/fq;
    for(int i=0;i<(int)ms.size();++i){
        Mode&x=ms[i];
        if(fabs(fq-x.fc)<=1e-9*fq){
            x.st=ST::CUT;
            continue;
        }
        if(x.fc<fq){
            x.st=ST::PROP;
            x.s=sqrt(1-(x.fc/fq)*(x.fc/fq));
            x.beta=k*x.s;
            x.lg=lam/x.s;
            x.vp=C0/x.s;
            x.vg=C0*x.s;
            x.z=(x.t==MT::TE?ETA/x.s:ETA*x.s);
        }
        else{
            x.st=ST::EVAN;
            x.alpha=(2*PI*x.fc/C0)*sqrt(1-(fq/x.fc)*(fq/x.fc));
        }
    }
}
string sts(ST s){
    if(s==ST::PROP)return "Propagating";
    if(s==ST::EVAN)return "Evanescent";
    return "At cutoff";
}
void partC(){
    prop(f);
    int n=ms.size(),np=npr(f);
    line('=',72);
    cout<<"PART C: PROPAGATION AT f = "<<setprecision(3)<<f*1e-9<<" GHz\n";
    line('=',72);
    cout<<"s = sqrt(1-(fc/f)^2), beta = k*s, lambda_g = lambda/s, vp = c/s, vg = c*s\n";
    cout<<"Z_TE = eta/s, Z_TM = eta*s, below cutoff alpha = kc*sqrt(1-(f/fc)^2)\n";
    cout<<"k = "<<2*PI*f/C0<<" rad/m, free-space lambda = "<<C0/f*1e3<<" mm\n\n";
    cout<<"Propagation status:\n";
    cout<<setw(4)<<"#"<<setw(11)<<"Mode"<<setw(12)<<"fc (GHz)"<<setw(14)<<"Status"<<setw(16)<<"alpha (Np/m)"<<"\n";
    line('-',57);
    for(int i=0;i<n;++i){
        cout<<setw(4)<<i+1<<setw(11)<<ms[i].lb<<setw(12)<<setprecision(3)<<ms[i].fc*1e-9<<setw(14)<<sts(ms[i].st);
        if(ms[i].st==ST::EVAN)cout<<setw(16)<<ms[i].alpha;
        else cout<<setw(16)<<"-";
        cout<<"\n";
    }
    cout<<"\nPropagation parameters of propagating modes:\n";
    cout<<setw(4)<<"#"<<setw(10)<<"Mode"<<setw(10)<<"fc(GHz)"<<setw(10)<<"beta"<<setw(11)<<"lambda_g"<<setw(10)<<"vp"<<setw(10)<<"vg"<<setw(10)<<"Z_TE"<<setw(10)<<"Z_TM"<<"\n";
    cout<<setw(4)<<""<<setw(10)<<""<<setw(10)<<""<<setw(10)<<"(rad/m)"<<setw(11)<<"(mm)"<<setw(10)<<"(1e8m/s)"<<setw(10)<<"(1e8m/s)"<<setw(10)<<"(ohm)"<<setw(10)<<"(ohm)"<<"\n";
    line('-',85);
    if(np==0)cout<<"  none, every mode is below cutoff or at cutoff\n";
    for(int i=0;i<np;++i){
        Mode&x=ms[i];
        cout<<setw(4)<<i+1<<setw(10)<<x.lb<<setw(10)<<setprecision(3)<<x.fc*1e-9<<setw(10)<<setprecision(2)<<x.beta<<setw(11)<<x.lg*1e3;
        cout<<setw(10)<<setprecision(4)<<x.vp*1e-8<<setw(10)<<x.vg*1e-8<<setprecision(1);
        if(x.t==MT::TE)cout<<setw(10)<<x.z<<setw(10)<<"-";
        else cout<<setw(10)<<"-"<<setw(10)<<x.z;
        cout<<"\n";
    }
    line('-',72);
    cout<<"Propagating modes at "<<setprecision(3)<<f*1e-9<<" GHz (binary search, fc < f):";
    for(int i=0;i<np;++i)cout<<(i?", ":" ")<<ms[i].lb;
    if(np==0)cout<<" none";
    cout<<"\nTotal propagating modes: "<<np<<" of "<<n<<"\n";
    for(int i=np;i<n;++i)if(ms[i].st==ST::CUT)cout<<"Note: "<<ms[i].lb<<" is exactly at cutoff: beta = 0, vg = 0, vp and lambda_g are infinite\n";
    if(np>0){
        double mx=ms[0].vp,mn=ms[0].vg;
        for(int i=1;i<np;++i){
            mx=max(mx,ms[i].vp);
            mn=min(mn,ms[i].vg);
        }
        cout<<"Highest phase velocity:";
        for(int i=0;i<np;++i)if(fabs(ms[i].vp-mx)<=1e-9*mx)cout<<" "<<ms[i].lb;
        cout<<", vp = "<<scientific<<setprecision(4)<<mx<<fixed<<" m/s = "<<mx/C0<<"c\n";
        cout<<"Lowest group velocity:";
        for(int i=0;i<np;++i)if(fabs(ms[i].vg-mn)<=1e-9*mn)cout<<" "<<ms[i].lb;
        cout<<", vg = "<<scientific<<mn<<fixed<<" m/s = "<<mn/C0<<"c\n";
        cout<<"(Both belong to the propagating mode with the highest fc, since vp = c/s and vg = c*s)\n";
    }
    bool pf=true,pv=true;
    for(int i=0;i<n;++i)if((i<np)!=(ms[i].st==ST::PROP))pf=false;
    for(int i=0;i<np;++i)if(fabs(ms[i].vp*ms[i].vg/(C0*C0)-1)>1e-9)pv=false;
    cout<<"Check: propagating modes form a prefix of the sorted list -> "<<(pf?"OK":"FAILED")<<"\n";
    cout<<"Check: vp*vg = c^2 for every propagating mode -> "<<(pv?"OK":"FAILED")<<"\n";
}
long long key(MT t,int m,int n){
    return (t==MT::TE?0LL:1LL)*1000000000000LL+m*1000000LL+n;
}
bool dig(string s){
    if(s.empty()||s.size()>5)return false;
    for(int i=0;i<(int)s.size();++i)if(!isdigit(s[i]))return false;
    return true;
}
bool parse(string s,MT&t,int&m,int&n){
    string u;
    for(int i=0;i<(int)s.size();++i)if(s[i]!='('&&s[i]!=')')u+=toupper(s[i]);
    if(u.size()<4)return false;
    string p=u.substr(0,2),r=u.substr(2);
    if(p=="TE")t=MT::TE;
    else if(p=="TM")t=MT::TM;
    else return false;
    size_t c=r.find(',');
    if(c==string::npos){
        if(r.size()!=2||!dig(r))return false;
        m=r[0]-'0';
        n=r[1]-'0';
        return true;
    }
    string x=r.substr(0,c),y=r.substr(c+1);
    if(!dig(x)||!dig(y))return false;
    m=stoi(x);
    n=stoi(y);
    return true;
}
void row(int i){
    Mode&x=ms[i];
    cout<<"  "<<setw(9)<<left<<x.lb<<right<<" fc = "<<setprecision(3)<<setw(8)<<x.fc*1e-9<<" GHz  "<<setw(11)<<left<<sts(x.st)<<right;
    if(x.st==ST::PROP){
        cout<<"  beta = "<<setprecision(2)<<x.beta<<" rad/m, lambda_g = "<<x.lg*1e3<<" mm, vp = "<<setprecision(4)<<x.vp*1e-8<<"e8, vg = "<<x.vg*1e-8<<"e8 m/s, ";
        cout<<(x.t==MT::TE?"Z_TE = ":"Z_TM = ")<<setprecision(1)<<x.z<<" ohm";
    }
    if(x.st==ST::EVAN)cout<<"  alpha = "<<setprecision(3)<<x.alpha<<" Np/m";
    cout<<"\n";
}
void findMode(){
    cout<<"Enter mode (TE10, TM11, or TE1,10 when an index is above 9): ";
    string s;
    if(!(cin>>s))exit(0);
    MT t;
    int m,n;
    if(!parse(s,t,m,n)){
        cout<<"Could not read \""<<s<<"\", use a format like TE10, TM21 or TM1,12\n";
        return;
    }
    string l=lbl(t,m,n);
    if(pos.count(key(t,m,n))){
        cout<<"Found (hash lookup, O(1) average):\n";
        row(pos[key(t,m,n)]);
        return;
    }
    if(t==MT::TE&&m==0&&n==0)cout<<"TE00 does not exist: constant Hz gives no transverse field\n";
    else if(t==MT::TM&&(m==0||n==0))cout<<l<<" does not exist: TM needs m >= 1 and n >= 1, since sin(0) = 0 makes Ez zero\n";
    else cout<<l<<" is a valid mode but lies outside the limits m_max = "<<M<<", n_max = "<<N<<"\n";
}
void below(){
    double fr=rd("Enter frequency (GHz): ")*1e9;
    int k=npr(fr);
    prop(fr);
    cout<<"Modes with fc below "<<setprecision(3)<<fr*1e-9<<" GHz, i.e. propagating at "<<fr*1e-9<<" GHz (binary search, O(log N)): "<<k<<"\n";
    cout<<"Parameters recalculated at "<<fr*1e-9<<" GHz:\n";
    if(k==0)cout<<"  none\n";
    for(int i=0;i<k;++i)row(i);
    for(int i=k;i<(int)ms.size();++i)if(ms[i].st==ST::CUT)cout<<"  "<<ms[i].lb<<" is exactly at cutoff at "<<fr*1e-9<<" GHz\n";
    prop(f);
}
void range(){
    double f1=rd("Enter lower limit f1 (GHz): ")*1e9;
    double f2=rd("Enter upper limit f2 (GHz): ")*1e9;
    if(f1>f2)swap(f1,f2);
    int l=lowb(f1),r=upb(f2);
    cout<<"Modes with "<<setprecision(3)<<f1*1e-9<<" <= fc <= "<<f2*1e-9<<" GHz (two binary searches, O(log N + k)): "<<r-l<<"\n";
    if(r==l)cout<<"  none\n";
    for(int i=l;i<r;++i)row(i);
}
void partD(){
    for(int i=0;i<(int)ms.size();++i)pos[key(ms[i].t,ms[i].m,ms[i].n)]=i;
    line('=',72);
    cout<<"PART D: SEARCH AND FILTER\n";
    line('=',72);
    cout<<"Option 1 and 3 show values at the operating frequency f = "<<setprecision(3)<<f*1e-9<<" GHz, option 2 recalculates at the frequency you enter\n";
    while(true){
        cout<<"\n1. Search a mode (e.g. TE10, TM11)\n";
        cout<<"2. Modes propagating at a frequency (fc below it)\n";
        cout<<"3. Modes with cutoff in a range [f1, f2]\n";
        cout<<"0. Exit\n";
        cout<<"Choice: ";
        int ch;
        if(!(cin>>ch)){
            if(cin.eof())break;
            cout<<"Enter 0, 1, 2 or 3\n";
            flush();
            continue;
        }
        if(ch==0)break;
        else if(ch==1)findMode();
        else if(ch==2)below();
        else if(ch==3)range();
        else cout<<"Enter 0, 1, 2 or 3\n";
    }
    cout<<"\nDone\n";
}
int main(){
    cout<<fixed;
    line('=',72);
    cout<<"RECTANGULAR WAVEGUIDE PROPAGATION ANALYSER (ECT307)\n";
    line('=',72);
    input();
    line('-',72);
    cout<<setprecision(3);
    cout<<"a = "<<a*1e3<<" mm, b = "<<b*1e3<<" mm, f = "<<f*1e-9<<" GHz, m_max = "<<M<<", n_max = "<<N<<"\n";
    cout<<"Air filled, c = 299792458 m/s, eta0 = 376.730 ohm\n";
    partA();
    partB();
    partC();
    partD();
    return 0;
}

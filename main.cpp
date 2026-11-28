#include <iostream>
#include <iomanip>
#include <vector>
#include <string>
#include <cmath>
#include <limits>
#include <cstdlib>
using namespace std;
const double C0=299792458.0;
const double ETA=376.730313;
const double PI=acos(-1.0);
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
    return 0;
}

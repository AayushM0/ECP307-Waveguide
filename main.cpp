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
    return 0;
}

// Simulación de fluidos 3D (fuego y humo) que hornea atlas de 8x8 cuadros con luz en varias direcciones.
// gcc -O3 -march=native -ffast-math -fopenmp simular.c -o simular -lm ; ./simular fuego|humo carpeta [N]
// Salida: <tipo>_luz.raw (R=luz derecha, G=izquierda, B=arriba) y <tipo>_dat.raw (R=opacidad, G=emisión, B=luz frente), RGB8 2048²; <tipo>.json con la escala por cuadro.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
static int N; static size_t C;
#define I(x,y,z) ((size_t)(z)*N*N+(size_t)(y)*N+(x))
#define PARA _Pragma("omp parallel for schedule(static)")
static float *F(void){return calloc(C,4);}
static inline float cl(float a,float b,float c){return a<b?b:a>c?c:a;}
static inline float mz(float a,float b,float t){return a+(b-a)*t;}
static inline float tri(const float*f,float x,float y,float z){
  x=cl(x,0,N-1.001f);y=cl(y,0,N-1.001f);z=cl(z,0,N-1.001f);int i=x,j=y,k=z;x-=i;y-=j;z-=k;size_t a=I(i,j,k);
  return mz(mz(mz(f[a],f[a+1],x),mz(f[a+N],f[a+N+1],x),y),mz(mz(f[a+(size_t)N*N],f[a+(size_t)N*N+1],x),mz(f[a+(size_t)N*N+N],f[a+(size_t)N*N+N+1],x),y),z);}
static float cub(const float*f,float x,float y,float z){ // B-spline cúbica: borra el dibujo de la grilla
  float P[3]={x,y,z},g0[3],h0[3],h1[3];for(int a=0;a<3;a++){float i=floorf(P[a]),t=P[a]-i,t2=t*t,t3=t2*t;float w0=(1-3*t+3*t2-t3)/6,w1=(4-6*t2+3*t3)/6,w3=t3/6,w2=1-w0-w1-w3;g0[a]=w0+w1;h0[a]=i-1+w1/(w0+w1);h1[a]=i+1+w3/(w2+w3);}
  float s=0;for(int c=0;c<8;c++){float k=((c&1)?1-g0[0]:g0[0])*((c&2)?1-g0[1]:g0[1])*((c&4)?1-g0[2]:g0[2]);s+=k*tri(f,(c&1)?h1[0]:h0[0],(c&2)?h1[1]:h0[1],(c&4)?h1[2]:h0[2]);}return s;}
static unsigned hs(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2147483647u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static float rn(int x,int y,int z){return (hs(x,y,z)&0xffffff)/8388608.f-1.f;}
static float ruido(float x,float y,float z){int i=floorf(x),j=floorf(y),k=floorf(z);x-=i;y-=j;z-=k;float a=x*x*(3-2*x),b=y*y*(3-2*y),c=z*z*(3-2*z);
  #define R(p,q,r) rn(i+p,j+q,k+r)
  return mz(mz(mz(R(0,0,0),R(1,0,0),a),mz(R(0,1,0),R(1,1,0),a),b),mz(mz(R(0,0,1),R(1,0,1),a),mz(R(0,1,1),R(1,1,1),a),b),c);}
static float fbm(float x,float y,float z,int o){float s=0,a=.5f;while(o--){s+=a*ruido(x,y,z);x=x*2.03f+7.1f;y=y*2.03f+3.7f;z=z*2.03f+11.3f;a*=.5f;}return s;}
static float *u,*v,*w,*t1,*t2,*t3,*a1,*a2,*d,*T,*f,*p,*q,*dv,*cx,*cy,*cz,*cm;
static void advecta(float*dst,const float*src,const float*U,const float*V,const float*W){ // MacCormack con límite
  PARA for(int z=0;z<N;z++)for(int y=0;y<N;y++)for(int x=0;x<N;x++){size_t i=I(x,y,z);a1[i]=tri(src,x-U[i],y-V[i],z-W[i]);}
  PARA for(int z=0;z<N;z++)for(int y=0;y<N;y++)for(int x=0;x<N;x++){size_t i=I(x,y,z);float b=tri(a1,x+U[i],y+V[i],z+W[i]);float r=a1[i]+.5f*(src[i]-b);
    float px=cl(x-U[i],0,N-1.001f),py=cl(y-V[i],0,N-1.001f),pz=cl(z-W[i],0,N-1.001f);size_t k=I((int)px,(int)py,(int)pz);float mn=1e9,mx=-1e9;
    for(int c=0;c<8;c++){float g=src[k+(c&1)+((c>>1)&1)*(size_t)N+((c>>2)&1)*(size_t)N*N];if(g<mn)mn=g;if(g>mx)mx=g;}dst[i]=cl(r,mn,mx);}
}
static void proyectar(int it){
  PARA for(int z=1;z<N-1;z++)for(int y=1;y<N-1;y++)for(int x=1;x<N-1;x++){size_t i=I(x,y,z);q[i]=.5f*(u[i+1]-u[i-1]+v[i+N]-v[i-N]+w[i+(size_t)N*N]-w[i-(size_t)N*N])-dv[i];}
  size_t A=(size_t)N*N;
  for(int k=0;k<it;k++)for(int c=0;c<2;c++){PARA for(int z=1;z<N-1;z++)for(int y=1;y<N-1;y++)for(int x=1+((y+z+c)&1);x<N-1;x+=2){size_t i=I(x,y,z);float g=(p[i-1]+p[i+1]+p[i-N]+p[i+N]+p[i-A]+p[i+A]-q[i])/6;p[i]+=1.8f*(g-p[i]);}}
  PARA for(int z=1;z<N-1;z++)for(int y=1;y<N-1;y++)for(int x=1;x<N-1;x++){size_t i=I(x,y,z);u[i]-=.5f*(p[i+1]-p[i-1]);v[i]-=.5f*(p[i+N]-p[i-N]);w[i]-=.5f*(p[i+A]-p[i-A]);}
}
static void remolinos(float e){size_t A=(size_t)N*N;
  PARA for(int z=1;z<N-1;z++)for(int y=1;y<N-1;y++)for(int x=1;x<N-1;x++){size_t i=I(x,y,z);
    cx[i]=.5f*((w[i+N]-w[i-N])-(v[i+A]-v[i-A]));cy[i]=.5f*((u[i+A]-u[i-A])-(w[i+1]-w[i-1]));cz[i]=.5f*((v[i+1]-v[i-1])-(u[i+N]-u[i-N]));cm[i]=sqrtf(cx[i]*cx[i]+cy[i]*cy[i]+cz[i]*cz[i]);}
  PARA for(int z=2;z<N-2;z++)for(int y=2;y<N-2;y++)for(int x=2;x<N-2;x++){size_t i=I(x,y,z);float gx=cm[i+1]-cm[i-1],gy=cm[i+N]-cm[i-N],gz=cm[i+A]-cm[i-A],l=1/(sqrtf(gx*gx+gy*gy+gz*gz)+1e-5f);gx*=l;gy*=l;gz*=l;
    float m=d[i]>.01f||T[i]>.01f?e:0;u[i]+=m*(gy*cz[i]-gz*cy[i]);v[i]+=m*(gz*cx[i]-gx*cz[i]);w[i]+=m*(gx*cy[i]-gy*cx[i]);}
}
#define LADO 256
int main(int c,char**arg){
  const char*tipo=arg[1];int fuego=!strcmp(tipo,"fuego"),polvo=!fuego;N=c>3?atoi(arg[3]):128;C=(size_t)N*N*N;float e=N/128.f;
  float**L[]={&u,&v,&w,&t1,&t2,&t3,&a1,&a2,&d,&T,&f,&p,&q,&dv,&cx,&cy,&cz,&cm};for(int i=0;i<18;i++)*L[i]=F();
  float h=N/2.f;int sm=fuego?17:polvo?91:53;
  // núcleo formado por varias bolas desparejas
  float B[14][4];int nb=fuego?14:11;srand(sm);
  #define AZ (rand()/(float)RAND_MAX*2-1)
  for(int b=0;b<nb;b++){float r=(fuego?.10f:.15f)*N;B[b][0]=h+AZ*r;B[b][1]=h*(fuego?.8f:.85f)+AZ*r*.8f;B[b][2]=h+AZ*r;B[b][3]=(fuego?.036f:.068f)*N*(.55f+.9f*fabsf(AZ));}
  PARA for(int z=0;z<N;z++)for(int y=0;y<N;y++)for(int x=0;x<N;x++){size_t i=I(x,y,z);float s=0,k=9.f/N;float n=fbm(x*k*1.3f+sm,y*k*1.3f,z*k*1.3f,5);
    for(int b=0;b<nb;b++){float X=x-B[b][0],Y=y-B[b][1],Z=z-B[b][2],r=sqrtf(X*X+Y*Y+Z*Z)/B[b][3];float g=cl((1.15f+n*1.1f-r)*3,0,1);if(g>s)s=g;}
    if(fuego){f[i]=s;T[i]=s*(1.f+.9f*n);d[i]=s*(.5f-.9f*n);}else d[i]=s*(.8f+.6f*n);
    float g=5.f/N,am=(fuego?1.5f:1.9f)*e,X=x*g,Y=y*g,Z=z*g,ep=.05f;
    #define P(a,X,Y,Z) fbm(X+a*31.7f+sm,Y+a*17.3f,Z-a*9.1f,3)
    float env=expf(-((x-h)*(x-h)+(y-h*.85f)*(y-h*.85f)+(z-h)*(z-h))/(N*N*.05f));
    u[i]=am*env*((P(3,X,Y+ep,Z)-P(3,X,Y-ep,Z))-(P(2,X,Y,Z+ep)-P(2,X,Y,Z-ep)))/(2*ep)*.6f;
    v[i]=am*env*((P(1,X,Y,Z+ep)-P(1,X,Y,Z-ep))-(P(3,X+ep,Y,Z)-P(3,X-ep,Y,Z)))/(2*ep)*.6f;
    w[i]=am*env*((P(2,X+ep,Y,Z)-P(2,X-ep,Y,Z))-(P(1,X,Y+ep,Z)-P(1,X,Y-ep,Z)))/(2*ep)*.6f;}
  unsigned char*O1=calloc(2048*2048,3),*O2=calloc(2048*2048,3);float esc[64],cyv[64];float medio=.12f*N,cen=h*.8f;float*lr=F(),*ll=F(),*lt=F(),*lf=F(),*de=F();
  for(int cu=0;cu<64;cu++){
    int sub=cu==0?0:3;
    for(int s=0;s<sub;s++){float paso=cu*3+s;
      float *tm;
      advecta(t1,u,u,v,w);advecta(t2,v,u,v,w);advecta(t3,w,u,v,w);advecta(a2,d,u,v,w);tm=d;d=a2;a2=tm;if(fuego){advecta(a2,T,u,v,w);tm=T;T=a2;a2=tm;advecta(a2,f,u,v,w);tm=f;f=a2;a2=tm;}
      tm=u;u=t1;t1=tm;tm=v;v=t2;t2=tm;tm=w;w=t3;t3=tm;
      float dis=fuego?(cu>34?1-.022f*(cu-34)/30:1):(cu>8?1-.018f*(cu-8)/56.f:1);
      PARA for(int z=0;z<N;z++)for(int y=0;y<N;y++)for(int x=0;x<N;x++){size_t i=I(x,y,z);float bo=cl(fminf(fminf(fminf(x,N-1-x),fminf(y,N-1-y)),fminf(z,N-1-z))/(8*e),0,1);
        if(fuego){float qm=fminf(f[i],f[i]*.085f+.002f);f[i]-=qm;T[i]=fmaxf(T[i],0)+qm*2.4f;d[i]+=qm*2.0f;float te=T[i];T[i]=te-(.010f*te+.030f*te*te*te/(1+te*te));dv[i]=qm*2.75f+(te>.2f?.003f*te:0);
          v[i]+=(.022f*T[i]-.002f*d[i])*e;}
        else{dv[i]=(paso<40?.022f*cl(d[i],0,1)*(1-paso/40):0);v[i]+=(polvo?.001f:.006f)*d[i]*e;}
        float ar=fuego?.968f:.975f;u[i]*=ar*bo;v[i]*=ar*bo;w[i]*=ar*bo;d[i]*=dis*bo;if(!fuego)d[i]=fmaxf(0,d[i]-.0012f*(cu/64.f));else if(cu>30)d[i]=fmaxf(0,d[i]-.0016f*(cu-30)/34);}
      remolinos(fuego?.42f:.46f);proyectar(36);
    }
    // encuadre: sigue el centro y el radio de la masa
    double m=0,my=0;for(size_t i=0;i<C;i++){int y=(i/N)%N;m+=d[i]*(1+T[i]);my+=d[i]*(1+T[i])*y;}my/=m+1e-6;float r=0;
    float*per=calloc(N,4);
    for(int z=0;z<N;z++)for(int y=0;y<N;y++)for(int x=0;x<N;x++){float g=d[I(x,y,z)]+T[I(x,y,z)];if(g>.05f){float X=x-h,Y=y-my;int k=sqrtf(X*X+Y*Y);if(k<N)per[k]+=g;}}
    double ac=0,tot=0;for(int k=0;k<N;k++)tot+=per[k];for(int k=0;k<N;k++){ac+=per[k];if(ac>.995*tot){r=k;break;}}free(per);
    r=fmaxf(r*1.12f,.1f*N);if(cu==0){medio=r;cen=my;}else{medio=fmaxf(medio,mz(medio,r,.5f));cen=mz(cen,my,.5f);}
    float M=fminf(medio,N*.5f);esc[cu]=2*M/N;cyv[cu]=(cen-h*.8f)/N;
    // luz por sumas acumuladas en los ejes
    float kd=(fuego?.34f:.27f)/e;
    PARA for(int z=0;z<N;z++)for(int y=0;y<N;y++)for(int x=0;x<N;x++){size_t i=I(x,y,z);de[i]=fmaxf(0,d[i]);}
    float ks=kd*.55f;
    PARA for(int z=0;z<N;z++)for(int y=0;y<N;y++){float s=0;for(int x=N-1;x>=0;x--){lr[I(x,y,z)]=s;s+=de[I(x,y,z)]*ks;}s=0;for(int x=0;x<N;x++){ll[I(x,y,z)]=s;s+=de[I(x,y,z)]*ks;}}
    PARA for(int z=0;z<N;z++)for(int x=0;x<N;x++){float s=0;for(int y=N-1;y>=0;y--){lt[I(x,y,z)]=s;s+=de[I(x,y,z)]*ks;}}
    PARA for(int y=0;y<N;y++)for(int x=0;x<N;x++){float s=0;for(int z=N-1;z>=0;z--){lf[I(x,y,z)]=s;s+=de[I(x,y,z)]*ks;}}
    int ox=(cu%8)*LADO,oy=(cu/8)*LADO;
    PARA for(int j=0;j<LADO;j++)for(int i=0;i<LADO;i++){
      float X=((i+.5f)/LADO*2-1),Y=(1-(j+.5f)/LADO*2),rr=sqrtf(X*X+Y*Y),bd=cl((1-rr)/.10f,0,1);bd=bd*bd*(3-2*bd);float gx=h+X*M,gy=cen+Y*M;
      float tr=1,R=0,G=0,Bt=0,Fr=0,E=0;
      for(float z=N-1;z>=0;z-=.5f){if(tri(de,gx,gy,z)<.001f&&(!fuego||tri(T,gx,gy,z)<.01f)){z-=.5f;continue;}float D=cub(de,gx,gy,z);float te=fuego?cub(T,gx,gy,z):0;if(D<.004f&&te<.02f)continue;
        // detalle fino: erosiona los bordes con ruido
        float n=fbm(gx*.23f/e,(gy-cyv[cu]*N*.7f)*.23f/e,z*.23f/e+cu*.05f,3);D=fuego?fmaxf(0,D*(1+.9f*n)-.02f):fmaxf(0,D*(1+n*(1.f+cu*.035f))-.03f-.10f*powf(cu/63.f,1.5f))*1.25f;
        float a=1-expf(-D*kd*.5f*(fuego?1.f:1.15f));float pes=tr*a;R+=pes*expf(-tri(lr,gx,gy,z));G+=pes*expf(-tri(ll,gx,gy,z));Bt+=pes*expf(-tri(lt,gx,gy,z));Fr+=pes*expf(-tri(lf,gx,gy,z));
        if(fuego){float x=fmaxf(0,te*(1+.7f*n)-.12f);E+=tr*x*x*x*.16f/e;}
        tr*=1-a;if(tr<.004f)break;}
      float al=1-tr,k=1/fmaxf(al,.02f);size_t o=((size_t)(oy+j)*2048+ox+i)*3;
      #define G8(q) (unsigned char)(255*sqrtf(cl(q,0,1))+.5f)
      O1[o]=G8(R*k);O1[o+1]=G8(G*k);O1[o+2]=G8(Bt*k);O2[o]=(unsigned char)(255*cl(al*bd,0,1)+.5f);O2[o+1]=G8((1-expf(-E*bd*1.2f)));O2[o+2]=G8(Fr*k);}
    fprintf(stderr,"cuadro %d esc %.2f centro %.2f masa %.0f\n",cu,esc[cu],cyv[cu],m);
  }
  char n[600];snprintf(n,600,"%s/%s_luz.raw",arg[2],tipo);FILE*o=fopen(n,"wb");fwrite(O1,3,2048*2048,o);fclose(o);
  snprintf(n,600,"%s/%s_dat.raw",arg[2],tipo);o=fopen(n,"wb");fwrite(O2,3,2048*2048,o);fclose(o);
  snprintf(n,600,"%s/%s.json",arg[2],tipo);o=fopen(n,"w");fprintf(o,"{\"escala\":[");for(int i=0;i<64;i++)fprintf(o,"%s%.3f",i?",":"",esc[i]);fprintf(o,"],\"centro\":[");for(int i=0;i<64;i++)fprintf(o,"%s%.3f",i?",":"",cyv[i]);fprintf(o,"]}");fclose(o);
}

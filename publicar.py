"""Publica el juego en la app instalada.
  python3 publicar.py juego "notas"      nueva versión del contenido (la app la descarga sola)
  python3 publicar.py apk                reconstruye el instalador con el contenido actual (solo si cambia android/)
Antes: copiar el juego a juego/ (sin docs). Claves en la carpeta CLAVES (nunca en este repositorio).
Necesita: aapt2, zipalign, apksigner, dalvik-exchange (apt), JDK y ANDROID_JAR (org.robolectric:android-all 14, de Maven Central)."""
import sys,os,re,json,hashlib,base64,zipfile,shutil,subprocess,pathlib
R=pathlib.Path(__file__).resolve().parent;JUEGO=pathlib.Path(os.environ.get('JUEGO',R/'juego'));K=pathlib.Path(os.environ.get('CLAVES','/mnt/project-files/claves-app'))
REPO='micastilloic-ops/ultimo-foco';RAIZ=f'https://raw.githubusercontent.com/{REPO}/main/'
RAIZ=os.environ.get('RAIZ_PRUEBA',RAIZ);SAL=pathlib.Path(os.environ.get('SALIDA',R))
NATIVO=1 # número del instalador: subirlo al cambiar android/. Se firma como versión mínima solo si el juego lo necesita (MINIMO)
MINIMO=1
run=lambda *a,**k:subprocess.run([str(x) for x in a],check=True,**k)
def sh(*a,**k):return subprocess.run([str(x) for x in a],check=True,capture_output=True,**k).stdout
def web(d,n):
    shutil.rmtree(d,ignore_errors=True);shutil.copytree(JUEGO,d,ignore=shutil.ignore_patterns('docs'))
    (d/'f').mkdir();css=''
    for w,s in((400,'normal'),(600,'normal'),(600,'italic'),(800,'italic')):
        for z,u in(('latin-ext','U+0100-02BA,U+1E00-1E9F,U+20A0-20C0'),('latin','U+0000-00FF,U+0131,U+0152-0153,U+02BB-02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215')):
            f=f'kanit-{z}-{w}-{s}.woff2';shutil.copy(R/'fuentes'/f,d/'f'/f);css+=f"@font-face{{font-family:Kanit;font-weight:{w};font-style:{s};font-display:block;src:url(f/{f}) format('woff2');unicode-range:{u}}}\n"
    h=(d/'index.html').read_text();h,c=re.subn(r'<link rel="stylesheet" href="https://fonts[^>]*>',lambda m:'<style>'+css+'</style>',h);assert c==1 and '//fonts.g' not in h
    (d/'index.html').write_text(h);(d/'version.txt').write_text(str(n))
def actual():
    p=SAL/'app'/'version.json';return json.loads(p.read_text())['v'] if p.exists() else 0
def juego(notas):
    n=actual()+1;t=pathlib.Path('/tmp/foco-web');web(t,n);a=SAL/'app';a.mkdir(parents=True,exist_ok=True)
    for x in sorted(a.glob('juego-*.zip'))[:]:
        if int(x.stem[6:])<n-1:x.unlink()
    o=a/f'juego-{n}.zip'
    with zipfile.ZipFile(o,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for p in sorted(t.rglob('*')):
            if p.is_file():z.writestr(zipfile.ZipInfo(p.relative_to(t).as_posix(),(2027,1,1,0,0,0)),p.read_bytes(),zipfile.ZIP_DEFLATED,9)
    sha=hashlib.sha256(o.read_bytes()).hexdigest();m=f'ultimo-foco|{MINIMO}|{n}|{sha}|{notas}'
    s=sh('openssl','dgst','-sha256','-sign',K/'actualizaciones.pem',input=m.encode())
    (a/'version.json').write_text(json.dumps(dict(v=n,nativo=MINIMO,sha=sha,notas=notas,firma=base64.b64encode(s).decode()),ensure_ascii=False)+'\n');print('juego',n,o.stat().st_size//1024,'KB')
def apk():
    n=actual();assert n,'primero: publicar.py juego';B=pathlib.Path('/tmp/foco-apk');shutil.rmtree(B,ignore_errors=True);(B/'cls').mkdir(parents=True);web(B/'assets'/'web',n);J=os.environ['ANDROID_JAR']
    pub=base64.b64encode(sh('openssl','rsa','-in',K/'actualizaciones.pem','-pubout','-outform','DER')).decode()
    src=B/'src';shutil.copytree(R/'android/src',src);f=src/'app/ultimofoco/Contenido.java';s=f.read_text()
    for a,b in(('__RAIZ__',RAIZ),('__APK__',f'https://github.com/{REPO}/raw/main/UltimoFoco.apk'),('__CLAVE__',pub),('__NATIVO__',str(NATIVO))):s=s.replace(a,b)
    f.write_text(s)
    run('javac','-nowarn','--release','8','-encoding','utf-8','-cp',J,'-d',B/'cls',*src.rglob('*.java'),stderr=subprocess.DEVNULL if not os.environ.get('VER') else None)
    run('dalvik-exchange','--dex','--min-sdk-version=26',f'--output={B}/classes.dex',B/'cls')
    run('aapt2','compile','--dir',R/'android/res','-o',B/'res.zip')
    M=B/'AndroidManifest.xml';t=(R/'android/AndroidManifest.xml').read_text();M.write_text(t.replace('usesCleartextTraffic="false"','usesCleartextTraffic="true"') if RAIZ.startswith('http:') else t) # solo la prueba usa http
    run('aapt2','link','-o',B/'a.apk','-I',J,'--manifest',M,'-A',B/'assets','--min-sdk-version','26','--target-sdk-version','34','--version-code',NATIVO*1000+n,'--version-name',f'{NATIVO}.{n}','-0','woff2','-0','webp',B/'res.zip')
    run('zip','-qj',B/'a.apk',B/'classes.dex');run('zipalign','-f','-p','4',B/'a.apk',B/'b.apk')
    run('apksigner','sign','--ks',K/'firma-apk.p12','--ks-type','PKCS12','--ks-key-alias','foco','--ks-pass',f'file:{K}/firma-apk.clave.txt','--min-sdk-version','26','--v3-signing-enabled','true','--out',SAL/'UltimoFoco.apk',B/'b.apk')
    for x in SAL.glob('*.idsig'):x.unlink()
    run('apksigner','verify','--min-sdk-version','26',SAL/'UltimoFoco.apk');print('apk',(SAL/'UltimoFoco.apk').stat().st_size//1024,'KB')
if __name__=='__main__':
    {'juego':lambda:juego(sys.argv[2]),'apk':apk}[sys.argv[1]]()

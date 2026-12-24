"""Test E2E (Playwright, Python). Uruchom: npm run build && npm run preview, potem python3 e2e/test_e2e.py
Wymaga: pip install playwright openpyxl pypdf pillow. Adres aplikacji: APP_URL (domyślnie http://localhost:4173/)."""
import asyncio,json,base64,os,re,sys
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out');os.makedirs(OUT,exist_ok=True)
URL=os.environ.get('APP_URL','http://localhost:4173/')
R=[];DL=[]
def chk(name,cond,info=''):
    R.append((name,bool(cond)));print(('PASS ' if cond else 'FAIL ')+name+(' | '+str(info) if info and not cond else ''))
ACTS=[ # day,type,h,m,start,place,dist,kcal,steps,floors,pace,note
 (1,'swim','',45,'07:00','Tarnobrzeg','1.5','400','','','','Basen'),
 (2,'tread','',20,'18:00','Siłownia','3','210','','','6:40','Bieżnia ąęłżźć'),
 (3,'stair','',15,'','Siłownia','','180','','48','','Piętra'),
 (4,'march','',35,'','Jezioro Tarnobrzeskie','3.2','150','4500','','','Marsz; średnik'),
 (5,'walk',1,10,'','Park','5.5','','7000','','','Cudzysłów "test"'),
 (6,'bike','',60,'','Wisła','20','500','','','','Rower'),
 (7,'mtb',1,30,'','Las','25','800','','','','Teren'),
 (8,'gym','',50,'','Siłownia','','350','','','','Siła'),
 (9,'hike',3,0,'','Bieszczady','12','1200','20000','','','Góry'),
 (10,'custom','',30,'','Dom','','','','','','Joga')]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={'width':1000,'height':1200},accept_downloads=True)
        pg=await ctx.new_page();errs=[]
        async def keep(d):
            p=os.path.join(OUT,'dl_'+d.suggested_filename);await d.save_as(p)
            DL.append({'filename':d.suggested_filename,'b64':base64.b64encode(open(p,'rb').read()).decode()})
        pg.on('download',lambda d:asyncio.ensure_future(keep(d)))
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        await pg.goto(URL);await pg.wait_for_timeout(1500)
        # ---- date tests
        lab=lambda:pg.locator('.mon').inner_text()
        chk('Aktualny miesiąc to Grudzień 2026',await lab()=='Grudzień 2026',await lab())
        async def cellcount(): return await pg.locator('button.cell:not(.out)').count()
        chk('Grudzień ma 31 dni',await cellcount()==31)
        # grudzien 2026 zaczyna sie we wtorek -> 2 komorka pierwszego wiersza
        first=await pg.evaluate("()=>[...document.querySelectorAll('button.cell')].findIndex(c=>!c.classList.contains('out'))")
        chk('1 grudnia 2026 to wtorek (indeks 1)',first==1,first)
        for _ in range(14): await pg.get_by_label('Następny miesiąc').click()
        chk('+14 miesięcy = Luty 2028',await lab()=='Luty 2028',await lab())
        chk('Luty 2028 (przestępny) ma 29 dni',await cellcount()==29,await cellcount())
        await pg.get_by_label('Poprzedni miesiąc').click()
        for _ in range(12): await pg.get_by_label('Poprzedni miesiąc').click()
        chk('Styczeń 2027 -> wstecz = Styczeń 2026? ',await lab()=='Styczeń 2027',await lab())
        await pg.get_by_label('Następny miesiąc').click()
        chk('Luty 2027 ma 28 dni',await cellcount()==28,await cellcount())
        await pg.get_by_text('Dzisiaj',exact=True).click()
        chk('Przycisk Dzisiaj wraca do Grudzień 2026',await lab()=='Grudzień 2026')
        chk('Dziś wyróżnione',await pg.locator('button.cell.today').count()==1)
        # ---- add 10 acts via UI
        for (d,t,h,m,st,pl,di,kc,stp,fl,pc,nt) in ACTS:
            await pg.locator(f'button.cell[aria-label^="{d} Grudzień"]').click()
            await pg.get_by_role('button',name='Dodaj aktywność',exact=True).click()
            if t=='custom':
                await pg.get_by_role('button',name='Inna aktywność').click()
                await pg.get_by_label('Nazwa własnej aktywności').fill('Joga domowa')
                await pg.get_by_label('Ikona (emoji)').fill('🤸')
            else:
                names={'swim':'Pływanie – basen','tread':'Bieżnia mechaniczna','stair':'Schody – Stairmaster','march':'Marsz','walk':'Chodzenie','bike':'Jazda na rowerze','mtb':'Rower terenowy','gym':'Siłownia','hike':'Wędrówki górskie'}
                await pg.locator('.tp button',has_text=names[t]).first.click()
            await pg.get_by_label('Czas: godziny').fill(str(h));await pg.get_by_label('Czas: minuty').fill(str(m))
            if st: await pg.get_by_label('Godzina rozpoczęcia (opcjonalnie)').fill(st)
            await pg.get_by_label('Miejsce').fill(pl)
            for lb,v in [('Dystans (km)',di),('Spalone kalorie',kc),('Liczba kroków',stp),('Liczba pięter',fl),('Średnie tempo (np. 6:15 min/km)',pc)]:
                if v: await pg.get_by_label(lb).fill(v)
            await pg.get_by_label('Notatka').fill(nt)
            await pg.get_by_role('button',name='Zapisz',exact=True).click()
            await pg.get_by_label('Zamknij').click()
        # wiele aktywnosci jednego dnia
        await pg.locator('button.cell[aria-label^="11 Grudzień"]').click()
        for n in ['Pływanie – basen','Marsz','Bieżnia mechaniczna']:
            await pg.get_by_role('button',name='Dodaj aktywność',exact=True).click()
            await pg.locator('.tp button',has_text=n).first.click();await pg.get_by_label('Czas: minuty').fill('20')
            await pg.get_by_role('button',name='Zapisz',exact=True).click()
        chk('11 grudnia: 3 karty w panelu dnia',await pg.locator('.card').count()==3,await pg.locator('.card').count())
        await pg.get_by_label('Zamknij').click()
        n11=await pg.locator('button.cell[aria-label^="11 Grudzień"] .ic').count()
        chk('11 grudnia: 3 ikony w kalendarzu',n11==3,n11)
        # edycja i usuwanie
        await pg.locator('button.cell[aria-label^="11 Grudzień"]').click()
        await pg.get_by_role('button',name='Usuń',exact=True).first.click();await pg.get_by_role('button',name='Tak, usuń').click()
        chk('Usunięcie aktywności działa',await pg.locator('.card').count()==2)
        await pg.get_by_role('button',name='Edytuj').first.click();await pg.get_by_label('Miejsce').fill('Edytowane');await pg.get_by_role('button',name='Zapisz',exact=True).click()
        chk('Edycja aktywności działa','Edytowane' in await pg.locator('.pn').inner_text())
        await pg.get_by_label('Zamknij').click()
        # ustawienia
        await pg.get_by_label('Ustawienia').click()
        await pg.get_by_label('Miesięczny cel (minuty)').fill('1500');await pg.get_by_label('Miesięczny cel (minuty)').blur()
        await pg.get_by_label('Motyw').select_option('light')
        await pg.get_by_role('button',name='Zamknij').click() if await pg.get_by_role('button',name='Zamknij').count() else None
        await pg.keyboard.press('Escape')
        await pg.wait_for_timeout(300)
        if await pg.locator('.ov').count(): await pg.get_by_label('Zamknij').click()
        # zapis po odswiezeniu
        await pg.reload();await pg.wait_for_timeout(1500)
        cnt=await pg.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('myactivity',1);q.onsuccess=()=>{const t=q.result.transaction('acts').objectStore('acts').getAll();t.onsuccess=()=>r(t.result)}})""")
        chk('Po odświeżeniu dane są w IndexedDB (12 aktywności)',len(cnt)==12,len(cnt))
        chk('Motyw jasny zapamiętany',await pg.evaluate("document.documentElement.dataset.theme")=='light')
        before=sorted(cnt,key=lambda a:a['id']);before_meta=await pg.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('myactivity',1);q.onsuccess=()=>{const t=q.result.transaction('meta').objectStore('meta').getAll();t.onsuccess=()=>r(t.result)}})""")
        bm={m['k']:m['v'] for m in before_meta}
        chk('Cel 1500 i własny rodzaj zapisane',bm.get('goal')==1500 and len(bm.get('custom',[]))==1,bm)
        await pg.screenshot(path=OUT+'/cal_light.png')
        # ---- BACKUP
        await pg.get_by_label('Ustawienia').click()
        await pg.get_by_role('button',name='Utwórz kopię zapasową').click();await pg.wait_for_timeout(1200)
        dl=list(DL)
        chk('Kopia zapasowa wygenerowana',len(dl)==1,dl and dl[0]['filename'])
        fn=dl[0]['filename'];chk('Nazwa pliku zawiera datę',re.fullmatch(r'MyActivity_Backup_\d{4}-\d{2}-\d{2}\.json',fn),fn)
        raw=base64.b64decode(dl[0]['b64']);open(OUT+'/'+fn,'wb').write(raw);bk=json.loads(raw)
        chk('JSON: 12 aktywności, schema 2, cel, motyw, custom',len(bk['acts'])==12 and bk['schema']==2 and bk['goal']==1500 and bk['theme']=='light' and len(bk['custom'])==1)
        # ---- usuniecie danych (wyczyszczenie przegladarki)
        await pg.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('myactivity',1);q.onsuccess=()=>{const t=q.result.transaction(['acts','meta'],'readwrite');t.objectStore('acts').clear();t.objectStore('meta').clear();t.oncomplete=()=>r()}})""")
        await pg.reload();await pg.wait_for_timeout(1200)
        chk('Po wyczyszczeniu: pusta baza, motyw ciemny',await pg.locator('.ic').count()==0 and await pg.evaluate("document.documentElement.dataset.theme")=='dark')
        await pg.get_by_label('Ustawienia').click()
        # uszkodzone pliki
        bad={'bad1.json':'to nie json {{{','bad2.json':json.dumps({'app':'inna','acts':[]}),'bad3.json':json.dumps({'app':'MyActivity','schema':2,'acts':[{'id':'1'}],'rest':[],'custom':[],'goal':1,'theme':'dark'}),
             'bad4.json':json.dumps({'app':'MyActivity','schema':99,'acts':[]}),'bad5.json':json.dumps({'app':'MyActivity','schema':2,'acts':[]})}
        for n,c in bad.items():
            open(OUT+'/'+n,'w').write(c)
            await pg.locator('input[type=file]').set_input_files(OUT+'/'+n);await pg.wait_for_timeout(300)
            t=await pg.locator('.pn').inner_text()
            chk('Odrzucono '+n,'Przywróć całość' not in t and ('Plik' in t or 'To nie jest' in t or 'uszkodzona' in t or 'nowszej' in t or 'Brakuje' in t),t[-160:])
        # poprawny plik
        await pg.locator('input[type=file]').set_input_files(OUT+'/'+fn);await pg.wait_for_timeout(300)
        t=await pg.locator('.pn').inner_text()
        chk('Podgląd: liczba aktywności i data kopii',('Aktywności w kopii: 12' in t) and 'Data kopii' in t and 'Uwaga' in t,t[-300:])
        await pg.get_by_role('button',name='Przywróć całość').click()
        chk('Wymaga potwierdzenia przed nadpisaniem',await pg.get_by_role('button',name='Tak, zastąp dane').count()==1)
        await pg.get_by_role('button',name='Tak, zastąp dane').click();await pg.wait_for_timeout(600)
        after=await pg.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('myactivity',1);q.onsuccess=()=>{const t=q.result.transaction('acts').objectStore('acts').getAll();t.onsuccess=()=>r(t.result)}})""")
        after=sorted(after,key=lambda a:a['id'])
        chk('Przywrócono 12 aktywności identycznych (daty, czasy, miejsca, pola)',after==before,(len(after)))
        am={m['k']:m['v'] for m in await pg.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('myactivity',1);q.onsuccess=()=>{const t=q.result.transaction('meta').objectStore('meta').getAll();t.onsuccess=()=>r(t.result)}})""")}
        chk('Przywrócono cel, motyw, własne rodzaje',am.get('goal')==1500 and am.get('theme')=='light' and am.get('custom')==bm.get('custom'),am.keys())
        chk('Motyw jasny zastosowany od razu',await pg.evaluate("document.documentElement.dataset.theme")=='light')
        chk('Komunikat o sukcesie','Przywrócono całość' in await pg.locator('.pn').inner_text())
        # scalanie bez duplikatów
        await pg.locator('input[type=file]').set_input_files(OUT+'/'+fn);await pg.wait_for_timeout(300)
        await pg.get_by_role('button',name='Połącz dane').click();await pg.wait_for_timeout(500)
        t=await pg.locator('.pn').inner_text()
        n2=await pg.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('myactivity',1);q.onsuccess=()=>{const t=q.result.transaction('acts').objectStore('acts').count();t.onsuccess=()=>r(t.result)}})""")
        chk('Scalanie: 0 nowych, 12 duplikatów pominięto, nadal 12',('dodano 0' in t) and ('pominięto 12' in t) and n2==12,t[-200:])
        # cofanie
        chk('Jest przycisk cofnięcia',await pg.get_by_role('button',name='Cofnij ostatnie przywrócenie').count()==1)
        # przywracanie na pusta baze + undo -> wraca stan sprzed (12 po scaleniu = 12)
        await pg.get_by_role('button',name='Cofnij ostatnie przywrócenie').click();await pg.wait_for_timeout(500)
        chk('Cofnięcie działa bez błędu','Cofnięto' in await pg.locator('.pn').inner_text())
        # test auto-backup przypomnienie
        await pg.get_by_label('Automatyczna kopia (przypomnienie)').select_option('daily')
        await pg.get_by_label('Zamknij').click() if await pg.get_by_label('Zamknij').count() else None
        chk('Przypomnienie o kopii automatycznej pojawia się',await pg.locator('.ban').count()==1)
        # ---- EKSPORT
        await pg.locator('.sn',has_text='Eksport').click()
        await pg.locator('input[type=date]').nth(0).fill('2026-12-01');await pg.locator('input[type=date]').nth(1).fill('2026-12-31')
        async def doexp(fmt):
            DL.clear()
            await pg.locator('select').first.select_option(fmt)
            await pg.get_by_role('button',name='Eksportuj').click()
            for _ in range(60):
                await pg.wait_for_timeout(250)
                d=list(DL)
                if d: break
            msg=await pg.locator('[role=status]').all_inner_texts()
            return (d[0] if d else None),msg
        # csv
        d,msg=await doexp('csv');chk('CSV wyeksportowany',d,msg)
        if d:
            raw=base64.b64decode(d['b64']);open(OUT+'/'+d['filename'],'wb').write(raw)
            chk('CSV: BOM UTF-8',raw[:3]==b'\xef\xbb\xbf');txt=raw.decode('utf-8-sig')
            import csv,io
            rows=list(csv.reader(io.StringIO(txt),delimiter=';'))
            chk('CSV: nagłówek + 12 wierszy',len(rows)==13,len(rows))
            chk('CSV: polskie znaki i cudzysłów',any('ąęłżźć' in r[12] for r in rows) and any('Cudzysłów "test"' in r[12] for r in rows))
            chk('CSV: średnik w notatce nie rozbija kolumn',all(len(r)==13 for r in rows))
        # xlsx
        d,msg=await doexp('xlsx');chk('XLSX wyeksportowany',d,msg)
        if d:
            open(OUT+'/'+d['filename'],'wb').write(base64.b64decode(d['b64']))
            import openpyxl;wb=openpyxl.load_workbook(OUT+'/'+d['filename']);ws=wb.active
            rows=list(ws.iter_rows(values_only=True))
            chk('XLSX: nagłówek i 12 aktywności',rows[0][0]=='Data' and sum(1 for r in rows[1:] if r[0] and str(r[0]).startswith('2026-12'))==12)
            flat=[c for r in rows for c in r if c is not None]
            chk('XLSX: podsumowanie na końcu','PODSUMOWANIE' in flat and 'Liczba treningów' in flat)
            r5=[r for r in rows if r[0]=='2026-12-05'][0]
            chk('XLSX: wartości liczbowe i tekst (czas 70, dystans 5.5, kroki 7000)',r5[4]==70 and r5[7]==5.5 and r5[9]==7000,r5)
            tot=[r for r in rows if r[0]=='Łączny czas (min)'][0][1]
            exp=sum((int(h or 0)*60+m) for (_,_,h,m,*_) in ACTS)+40
            chk('XLSX: suma czasu zgodna z danymi',tot==exp,(tot,exp))
        # png
        d,msg=await doexp('png');chk('PNG wyeksportowany',d,msg)
        if d:
            open(OUT+'/'+d['filename'],'wb').write(base64.b64decode(d['b64']))
            from PIL import Image;im=Image.open(OUT+'/'+d['filename']);chk('PNG: poprawny obraz 1200 px szerokości',im.size[0]==1200 and im.size[1]>800,im.size)
        # png 3 miesiące
        await pg.locator('input[type=date]').nth(0).fill('2026-10-01')
        d,msg=await doexp('png');chk('PNG 3 miesiące (wyższy obraz)',d,msg)
        if d:
            open(OUT+'/png3.png','wb').write(base64.b64decode(d['b64']));im3=Image.open(OUT+'/png3.png');chk('PNG 3 mies. wyższy niż 1 mies.',im3.size[1]>im.size[1]*2.5,im3.size)
        await pg.locator('input[type=date]').nth(0).fill('2026-12-01')
        # pdf
        d,msg=await doexp('pdf');chk('PDF wyeksportowany',d,msg)
        if d:
            open(OUT+'/'+d['filename'],'wb').write(base64.b64decode(d['b64']))
            from pypdf import PdfReader;pr=PdfReader(OUT+'/'+d['filename']);chk('PDF: poprawny, ≥2 strony (raport+kalendarz+tabela)',len(pr.pages)>=2,len(pr.pages))
        # pdf bez kalendarza
        await pg.get_by_label('Dołącz kalendarz miesięczny z ikonami').uncheck()
        d2,_=await doexp('pdf')
        if d2:
            open(OUT+'/pdf2.pdf','wb').write(base64.b64decode(d2['b64']));chk('PDF bez kalendarza ma mniej stron',len(PdfReader(OUT+'/pdf2.pdf').pages)<len(pr.pages),(len(PdfReader(OUT+'/pdf2.pdf').pages),len(pr.pages)))
        # walidacja
        await pg.locator('input[type=date]').nth(0).fill('2027-01-01');await pg.locator('input[type=date]').nth(1).fill('2026-12-01')
        DL.clear();await pg.get_by_role('button',name='Eksportuj').click();await pg.wait_for_timeout(300)
        chk('Odwrócony zakres dat: komunikat błędu, brak pliku',len(DL)==0 and await pg.locator('.err').count()>=1)
        await pg.locator('input[type=date]').nth(0).fill('2030-01-01');await pg.locator('input[type=date]').nth(1).fill('2030-01-31')
        await pg.get_by_role('button',name='Eksportuj').click();await pg.wait_for_timeout(300)
        chk('Pusty okres: komunikat, brak pliku','Brak aktywności' in await pg.locator('.err').inner_text())
        # statystyki + historia
        await pg.locator('.sn',has_text='Statystyki').click();await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT+'/stats.png',full_page=True)
        st=await pg.locator('.sg').inner_text();chk('Statystyki: karty i wykresy',await pg.locator('.ch svg').count()==4 and 'Treningi' in st)
        await pg.locator('.sn',has_text='Aktywności').click()
        await pg.get_by_placeholder('Szukaj (rodzaj, miejsce, notatka)…').fill('Bieszczady')
        chk('Wyszukiwanie w historii',await pg.locator('.card').count()==1,await pg.locator('.card').count())
        # mobile
        await pg.locator('.sn',has_text='Kalendarz').click()
        await pg.set_viewport_size({'width':390,'height':844});await pg.wait_for_timeout(300)
        ov=await pg.evaluate("document.documentElement.scrollWidth>document.documentElement.clientWidth")
        chk('Telefon 390px: brak poziomego przewijania',not ov)
        await pg.screenshot(path=OUT+'/mobile.png')
        chk('Brak błędów JS w konsoli',not errs,errs)
        await b.close()
    f=[n for n,c in R if not c];print('\nWYNIK: %d/%d'%(len(R)-len(f),len(R)),'NIEUDANE:',f)
asyncio.run(main())

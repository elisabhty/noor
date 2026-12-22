"""Parcours complet de l'app dans un navigateur : cocher, compter, voyager, chercher, sauvegarder, effacer…
Avant : `npm run build && npx vite preview --port 4179`. Puis : `python3 tests/web/e2e.py` (demande Playwright pour Python).
NOOR_URL et CHROME changent l'adresse et le navigateur."""
import json, os
from playwright.sync_api import sync_playwright

BASE = os.environ.get("NOOR_URL", "http://localhost:4179/")
CHROME = os.environ.get("CHROME")
PLACES = [
 {"id":"par","fr":"Paris","en":"Paris","cc":"FR","lat":48.8534,"lng":2.3488,"tz":"Europe/Paris"},
 {"id":"mam","fr":"Casablanca","en":"Casablanca","cc":"MA","lat":33.5883,"lng":-7.6114,"tz":"Africa/Casablanca","label":"Maman"},
 {"id":"mtl","fr":"Montréal","en":"Montreal","cc":"CA","lat":45.5088,"lng":-73.5878,"tz":"America/Toronto","label":"Yasmine"},
 {"id":"mec","fr":"La Mecque","en":"Mecca","cc":"SA","lat":21.4267,"lng":39.8261,"tz":"Asia/Riyadh"}]
def state(lang, extra):
    s = {"onboarded": True, "lang": lang, "name": "Elisa", "reason": "peace", "level": "level2", "wants": ["want1","want2"], "places": PLACES, "here": "par", "phoneZone": "Europe/Paris",
         "journeyStart": "2026-12-20", "journeyDone": [0,1], "favs": ["2:152"], "track": True, "trackedSince": "2026-12-01",
         "marks": {"2026-12-22": {"fajr": 1, "dhuhr": 1}, "2026-12-21": {"fajr":1,"dhuhr":1,"asr":1,"maghrib":1,"isha":1}, "2026-12-20": {"dhuhr":1,"asr":1,"maghrib":1,"isha":1}},
         "dhikr": {"idx":0,"count":12,"total":842,"day":"2026-12-22","seq":True,"finished":False}}
    s.update(extra or {}); return s

ok=0; bad=[]
def check(name, cond):
    global ok
    if cond: ok+=1
    else: bad.append(name); print("✗",name)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--no-sandbox"])
    def page(t="2026-12-22T14:44:00", extra=None, hash="", tz="Europe/Paris", raw=None):
        ctx=b.new_context(viewport={"width":390,"height":844},locale="fr-FR",timezone_id=tz,has_touch=True,reduced_motion="reduce",accept_downloads=True); pg=ctx.new_page(); pg.errs=[]
        pg.on("pageerror",lambda e:pg.errs.append(str(e))); pg.set_default_timeout(6000)
        st=raw if raw is not None else state('fr',{"marks":{},**(extra or {})})
        ctx.add_init_script(f"if(!sessionStorage.s){{sessionStorage.s=1;localStorage.setItem('noor.v2',{json.dumps(json.dumps(st))})}}")
        pg.goto(f"{BASE}?t={t}{hash}"); pg.wait_for_timeout(700); return pg
    S=lambda pg: pg.evaluate("JSON.parse(localStorage.getItem('noor.v2'))")
    # 1. la prière, puis le dhikr qui suit
    pg=page(); check("carte Asr", pg.get_by_text("C’est l’heure d’Asr").count()==1)
    pg.get_by_role("button",name="J’ai prié").click(); pg.wait_for_timeout(300)
    check("Asr cochée", S(pg)["marks"]["2026-12-22"].get("asr") is not None); check("puis le tasbih", pg.get_by_text("Après Asr").count()==1)
    pg.get_by_role("button",name="Commencer").click(); pg.wait_for_timeout(300); btn=pg.get_by_role("button",name="Compter")
    for _ in range(100): btn.click(no_wait_after=True)
    pg.wait_for_timeout(300); s=S(pg); check("100 dhikr, enchaînement fini", s["dhikr"]["finished"] and s["dhikr"]["total"]==942); check("tasbih fait", s["done"].get("tasbih")=="2026-12-22:asr")
    pg.get_by_role("button",name="Accueil").click(); pg.wait_for_timeout(300); check("la carte tasbih a disparu", pg.get_by_text("Après Asr").count()==0)
    # 2. masquer un moment
    if pg.get_by_role("button",name="Masquer pour aujourd’hui").count():
        n=pg.locator("section[aria-label=Maintenant] p").first.inner_text(); pg.get_by_role("button",name="Masquer pour aujourd’hui").click(); pg.wait_for_timeout(300); check("moment masqué", pg.get_by_text(n,exact=True).count()==0)
    # 3. lieu : ajouter, renommer, y être, supprimer
    pg.get_by_role("button",name="Ajouter un lieu").first.click(); pg.wait_for_timeout(600); pg.locator(".sheet input").fill("tokyo"); pg.wait_for_timeout(500); pg.locator(".sheet").get_by_text("Japon").first.click(); pg.wait_for_timeout(200); pg.locator(".sheet input").fill("Aya"); pg.locator(".sheet button:text-is('Ajouter')").click(); pg.wait_for_timeout(400)
    s=S(pg); aya=[x for x in s["places"] if x.get("label")=="Aya"]; check("Tokyo ajoutée", len(aya)==1 and aya[0]["tz"]=="Asia/Tokyo"); check("ligne d’Aya", pg.get_by_text("22:44").count()>=1)
    pg.get_by_role("button",name="Aya").click(); pg.wait_for_timeout(500); pg.get_by_text("J’y suis en ce moment").click(); pg.wait_for_timeout(500); check("Noor passe à Tokyo", S(pg)["here"]==aya[0]["id"] and pg.locator("header").get_by_text("Tokyo").count()==1)
    # 4. carte du monde : glisser la règle
    pg.goto(f"{BASE}?t=2026-12-22T14:44:00#world"); pg.reload(); pg.wait_for_timeout(1500); band=pg.locator(".sheet .touch-none.h-9").first; bx=band.bounding_box(); pg.mouse.move(bx["x"]+40,bx["y"]+10); pg.mouse.down(); pg.mouse.move(bx["x"]+bx["width"]*.6,bx["y"]+10,steps=6); pg.mouse.up(); pg.wait_for_timeout(300)
    check("la règle change l’heure", pg.get_by_role("button",name="Revenir à maintenant").count()==1); pg.get_by_role("button",name="Revenir à maintenant").click(); pg.wait_for_timeout(200); check("retour à maintenant", pg.get_by_text("Maintenant",exact=True).count()>=1)
    check("aucune erreur 1", not pg.errs); print(pg.errs[:3]); pg.context.close()
    # 5. pause : rien ne presse, la série est gardée
    pg=page(hash="#light"); pg.get_by_role("button",name="Me mettre en pause").click(); pg.wait_for_timeout(300); check("en pause", S(pg)["pauses"][0]["to"] is None); pg.get_by_role("button",name="Fermer").click(); pg.wait_for_timeout(400); check("plus de carte Asr", pg.get_by_text("C’est l’heure d’Asr").count()==0); pg.context.close()
    # 6. voyage : lieu connu, puis inconnu
    pg=page(tz="Africa/Casablanca"); check("suit vers Casablanca", S(pg)["here"]=="mam" and pg.get_by_text("Bienvenue à Casablanca").count()==1); pg.get_by_role("button",name="Garder Paris").click(); pg.wait_for_timeout(300); check("revient à Paris", S(pg)["here"]=="par"); pg.context.close()
    pg=page(tz="Asia/Tokyo"); pg.get_by_role("button",name="Oui, j’y suis").click(); pg.wait_for_timeout(300); check("Tokyo devient ici", pg.locator("header").get_by_text("Tokyo").count()==1); pg.context.close()
    # 7. rappels, réveil, langue, sauvegarde
    pg=page(hash="#reminders"); pg.get_by_role("switch",name="Toutes les prières").click(); pg.get_by_role("switch",name="Réveil de Fajr").click(); pg.wait_for_timeout(200); s=S(pg); check("cinq rappels", all(s["remind"]["prayers"][k]["on"] for k in ["fajr","dhuhr","asr","maghrib","isha"])); check("réveil", s["remind"]["alarm"]["on"]); pg.context.close()
    pg=page(hash="#settings"); pg.get_by_role("radio",name="English").click(); pg.wait_for_timeout(300); check("anglais", pg.get_by_text("Settings").count()>=1 and pg.evaluate("document.documentElement.lang")=="en")
    with pg.expect_download() as d: pg.get_by_role("button",name="Save a copy").click()
    path=d.value.path(); data=json.load(open(path)); check("copie enregistrée", data["app"]=="noor" and len(data["data"]["places"])==4)
    pg.get_by_role("button",name="Erase everything").click(); pg.get_by_role("button",name="Erase",exact=True).click(); pg.wait_for_timeout(500); check("tout effacé, accueil", pg.get_by_role("button",name="Commencer").count()+pg.get_by_role("button",name="Get started").count()==1); pg.context.close()
    # 8. jeûnes à rattraper
    pg=page(hash="#calendar/fasting"); [pg.get_by_role("button",name="Un de plus").click() for _ in range(3)]; pg.wait_for_timeout(200); check("plan de rattrapage", pg.get_by_text("Le rythme que propose Noor").count()==1); pg.get_by_role("button",name="J’ai jeûné aujourd’hui").click(); pg.wait_for_timeout(200); check("reste 2", S(pg)["qada"]["left"]==2); pg.context.close()
    # 9. Coran : lire, garder, reprendre
    pg=page(hash="#quran/18"); pg.wait_for_timeout(900); pg.evaluate("document.querySelector('main').scrollTo(0,3000)"); pg.wait_for_timeout(1500); r=S(pg)["reading"]; check("reprise retenue", r and r["s"]==18 and r["a"]>3); pg.get_by_role("button",name="Coran").first.click(); pg.wait_for_timeout(300); check("bouton Reprendre", pg.get_by_text("Reprendre").count()==1); pg.context.close()
    # 10. première version reprise
    old={"onboarded":True,"lang":"fr","name":"Elisa","reason":"peace","place":{"name":"Paris","lat":48.8566,"lng":2.3522},"method":"france12","favs":["2:152"],"dhikrTotal":50}
    ctx=b.new_context(viewport={"width":390,"height":844},locale="fr-FR",timezone_id="Europe/Paris"); pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); ctx.add_init_script(f"if(!localStorage.getItem('noor.v2'))localStorage.setItem('noor.v1',{json.dumps(json.dumps(old))})"); pg.goto(BASE+"?t=2026-12-22T14:44:00"); pg.wait_for_timeout(900); check("version 1 reprise sans refaire l’accueil", pg.locator("header").get_by_text("Paris").count()==1 and not errs); ctx.close()
    # 11. sans aucun lieu
    pg=page(raw={"onboarded":True,"lang":"fr"}); check("invite à choisir une ville", pg.get_by_role("button",name="Choisir ma ville").count()==1)
    for t in ["Coran","Prières","Dhikr","Widgets"]: pg.locator("nav").get_by_role("button",name=t).click(); pg.wait_for_timeout(250)
    for h in ["world","light","calendar","qibla","flight","settings","ask","reminders","journey","calibrate/x","place/x"]:
        pg.evaluate("h=>{location.hash=h}",h); pg.reload(); pg.wait_for_timeout(500)
    check("aucune erreur sans lieu", not pg.errs); print(pg.errs[:4]); pg.context.close(); b.close()
print(ok,"réussis,",len(bad),"ratés",bad)
raise SystemExit(1 if bad else 0)

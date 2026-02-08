# Deploying Avazxanov boshqaruvi 🚀

Ushbu loyihani butun dunyo ko'rishi uchun internetga (deploy) joylashtirish juda oson. Biz bepul va xavfsiz **Vercel** yoki **Netlify** platformalaridan foydalanamiz.

## 1-qadam: GitHub-ga yuklash 🛠️
Agar kodingiz GitHub-da bo'lsa, keyingi bosqichga o'ting. Agar yo'q bo'lsa:
1. [GitHub.com](https://github.com) saytida yangi repozitoriya yarating.
2. Terminalda kodingizni yuklang:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/SIZNING_PROFIL/REPO_NOMI.git
   git push -u origin main
   ```

## 2-qadam: Vercel orqali Deploy qilish 🌐
1. [Vercel.com](https://vercel.com) saytiga kiring va GitHub orqali ro'yxatdan o'ting.
2. **"Add New"** -> **"Project"** tugmasini bosing.
3. GitHub-dagi loyihangizni tanlang (**Import**).
4. **Build Settings:**
   - Framework Preset: `Vite` (avtomatik aniqlanishi kerak).
   - Build Command: `npm run build`.
   - Output Directory: `dist`.
5. **"Deploy"** tugmasini bosing. Bir necha soniyadan so'ng saytingiz manzili (masalan, `project-name.vercel.app`) tayyor bo'ladi!

## Muhim eslatma (HTTPS) ⚠️
Kamera va qo'lni aniqlash funksiyasi faqat **HTTPS** protokoli orqali ishlaydi. 
- Vercel va Netlify avtomatik ravishda HTTPS beradi, shuning uchun muammo bo'lmaydi.
- Mahaliy tarmoqda (Local Network) ishlatayotganda, telefoningizda brauzer kameraga ruxsat bermasligi mumkin. Shuning uchun har doim `vercel.app` kabi xavfsiz manzildan foydalaning.

## Telefonda ishlatish 📱
Site tayyor bo'lgach, telefoningizda brauzerni oching va sayt manzilini yozing. Sayt kameraga ruxsat so'raydi – **Ruxsat bering**. Zarrachalarni ekranga tegish (touch) orqali yoki qo'l ishoralari bilan boshqarishingiz mumkin!

Omad! ✨🪐🚀

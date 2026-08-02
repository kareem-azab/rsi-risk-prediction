<div dir="rtl">

# مشروع واجهة توقع مخاطر RSI للمبرمجين

## الهدف

استبدال واجهة Gradio بتطبيق ويب: واجهة Next.js في `frontend`، وخدمة FastAPI في `backend`. يعتمد التطبيق على نموذج **Tuned Logistic Regression** الموجود في الـ notebook؛ يتنبأ بفئتين: `Low` و`High`.

## هيكل المشروع

```
frontend/  واجهة Next.js
backend/   FastAPI + ملف النموذج
```

## التشغيل محلياً

1. انسخ `frontend/.env.local.example` إلى `frontend/.env.local`.
2. داخل `backend` أنشئ بيئة Python وثبّت `pip install -r requirements.txt`، ثم نفّذ `uvicorn app.main:app --reload`.
3. داخل `frontend` نفّذ `npm install` ثم `npm run dev`.

## النشر على Vercel (بدون Docker)

أنشئ مشروعين من نفس مستودع GitHub:

1. مشروع الـ API: حدّد **Root Directory** إلى `backend`. تُكتشف دالة Python في `api/index.py` تلقائياً. أضف متغير `FRONTEND_ORIGIN` بعنوان تطبيق الواجهة بعد نشره.
2. مشروع الواجهة: حدّد **Root Directory** إلى `frontend`. أضف `NEXT_PUBLIC_API_URL` بعنوان مشروع الـ API، من دون شرطة مائلة في النهاية، ثم أعد النشر.

لا يتطلب المشروع Docker. تأكد من إبقاء `backend/models/tuned_lr_rsi_risk_model.joblib` ضمن Git؛ فهو ضروري لعمل الـ API.

## API

- `GET /health`: التحقق من جاهزية الخدمة والنموذج.
- `POST /predict`: يستقبل بيانات النموذج ويعيد الفئة والاحتمالات.

## إرسال النتيجة إلى البريد الإلكتروني

انسخ `backend/.env.example` إلى `backend/.env` ثم أضف القيم التالية محلياً، أو ضعها ضمن **Environment Variables** لمشروع الـ Backend في Vercel:

```env
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USERNAME=your-smtp-username
SMTP_PASSWORD=your-smtp-password
SMTP_USE_TLS=true
EMAIL_FROM=RSI Predictor <no-reply@your-domain.com>
```

بعد ذلك يكتب المستخدم بريده في حقل **Email for your result**، وعند الضغط على **Predict My Risk** يتلقى رسالة تحتوي على مستوى الخطورة والنسب. لا تحفظ الخدمة البريد أو بيانات التقييم.

> النتيجة تقدير تقني من نموذج تعلم آلي وليست تشخيصاً أو نصيحة طبية.

</div>

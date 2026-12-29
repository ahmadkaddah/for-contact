# إقفال أمان الاستديو | Studio security setup

الكود صار يستخدم Firebase Authentication بدل كلمة مرور مكتوبة بالكود.
ملفات الصور بتضل على Cloudinary لأن Firebase Storage صار يتطلب خطة Blaze
المدفوعة، فبدل الترقية بنقيّد الـpreset وبنحمي الدخول وقاعدة البيانات.
ضل عليك خطوات بالكونسول، بدونها الحماية مش كاملة. **لا تستعمل كلمة المرور القديمة أبداً**، لأنها كانت منشورة بالكود
وبضل موجودة بتاريخ Git حتى بعد حذفها من الملف الحالي.

The code now uses Firebase Authentication instead of a hardcoded password.
Image files stay on Cloudinary because Firebase Storage now requires the paid
Blaze plan; instead of upgrading, restrict the preset and protect login and
the database. Console steps remain; without them protection is incomplete. **Never reuse the old password** —
it was public in the code and remains in Git history.

## 1) أنشئ حساب الأدمن | Create the admin user

مشروع الاستديو هو `forportfolio-12e53`:

1. افتح [Firebase Console](https://console.firebase.google.com/) واختر المشروع.
2. من القائمة: **Build → Authentication → Get started**.
3. فعّل **Email/Password** من تبويب **Sign-in method**.
4. من تبويب **Users → Add user**: حط بريدك وكلمة مرور **جديدة وقوية**.
5. انسخ **User UID** تبع الحساب، رح تحتاجه بالقواعد تحت.

## 2) قواعد Realtime Database | Database rules

من **Build → Realtime Database → Rules**، الصق هاي القواعد بعد ما تبدّل
`REPLACE_WITH_YOUR_UID` بالـUID تبعك، وبعدين **Publish**:

```json
{
  "rules": {
    "gallery": {
      "images": {
        ".read": true,
        ".write": "auth != null && auth.uid === 'REPLACE_WITH_YOUR_UID'",
        "$imageId": {
          ".validate": "newData.hasChildren(['url', 'timestamp']) && newData.child('url').isString() && newData.child('url').val().length < 2048 && newData.child('timestamp').isNumber()"
        }
      }
    },
    ".read": false,
    ".write": false
  }
}
```

هيك الصور بتنقرأ علناً (المعرض عام)، بس الرفع والحذف إلك وحدك.

## 3) قيّد preset الرفع بـCloudinary | Restrict the Cloudinary preset

من [Cloudinary Console](https://console.cloudinary.com/) روح على
**Settings → Upload → Upload presets** وافتح الـpreset المستعمل بالموقع، وخلّي:

- **Signing mode:** Unsigned (لازم للرفع من المتصفح بدون سيرفر).
- **Folder:** `studio`
- **Allowed formats:** `jpg, png, webp, gif` بس.
- حد أقصى لحجم الملف إذا الخيار ظاهر عندك (مثلاً 10MB).
- أي خيار ثاني مش محتاجه، سكّره.

هيك حتى لو حدا عرف اسم الـpreset، أقصى ما بيقدر يعمله يرفع صورة لمجلد
studio، ومش رح تظهر بالموقع لأن قاعدة البيانات ما بتقبل إدخالات إلا من
حسابك. الحل الأقوى مستقبلاً هو رفع موقّع عبر Cloudflare Worker بيتحقق من
تسجيل دخولك قبل التوقيع.

## 4) سكّر المنافذ القديمة | Close the old doors

- حذف صورة من الموقع بيشيلها من المعرض، وحذف ملفها نهائياً بيكون من كونسول
  Cloudinary نفسه.
- **مشروع عدّاد الزيارات** `my-contact-93149`: العدّاد انشال من الموقع، فحط
  قواعد قاعدة بياناته `.read: false` و`.write: false`، أو احذف المشروع إذا
  ما عاد إله استعمال ثاني.
- إذا كلمة المرور القديمة مستعملة بأي حساب ثاني، غيّرها هناك كمان.

## ملاحظات | Notes

- مفاتيح Firebase اللي بالكود (`apiKey` وغيرها) مش أسرار؛ هي بتعرف المشروع
  بس، والحماية الحقيقية من القواعد فوق.
- تسجيل الدخول صار بالبريد وكلمة المرور من صفحة الاستديو، والجلسة بتخلص
  لما تسكّر التبويب.
- الصور الجديدة بتنضغط بالمتصفح قبل الرفع (أقصى بعد 1600px).

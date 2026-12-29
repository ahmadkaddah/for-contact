# إقفال أمان الاستديو | Studio security setup

الكود صار يستخدم Firebase Authentication وFirebase Storage بدل كلمة مرور مكتوبة
بالكود ورفع Cloudinary غير الموقّع. ضل عليك 4 خطوات بالكونسول، بدونها الحماية
مش كاملة. **لا تستعمل كلمة المرور القديمة أبداً**، لأنها كانت منشورة بالكود
وبضل موجودة بتاريخ Git حتى بعد حذفها من الملف الحالي.

The code now uses Firebase Authentication and Firebase Storage instead of a
hardcoded password and unsigned Cloudinary uploads. Four console steps remain;
without them the protection is incomplete. **Never reuse the old password** —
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

## 3) قواعد Storage | Storage rules

من **Build → Storage → Rules**، الصق بعد تبديل الـUID، وبعدين **Publish**.
إذا Storage مش مفعّل، فعّله أولاً من نفس الصفحة:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /studio/{fileName} {
      allow read: if true;
      allow create, update: if request.auth != null
        && request.auth.uid == 'REPLACE_WITH_YOUR_UID'
        && request.resource.size < 10 * 1024 * 1024
        && request.resource.contentType.matches('image/.*');
      allow delete: if request.auth != null
        && request.auth.uid == 'REPLACE_WITH_YOUR_UID';
    }
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

## 4) سكّر المنافذ القديمة | Close the old doors

- **Cloudinary:** من الإعدادات، عطّل أو احذف الـunsigned upload preset القديم.
  اسمه كان منشوراً بالكود، فأي حدا بيقدر يرفع على حسابك لحد ما تعطّله.
  الصور القديمة بتضل ظاهرة بالموقع، وحذفها بيكون من كونسول Cloudinary نفسه.
- **مشروع عدّاد الزيارات** `my-contact-93149`: العدّاد انشال من الموقع، فحط
  قواعد قاعدة بياناته `.read: false` و`.write: false`، أو احذف المشروع إذا
  ما عاد إله استعمال ثاني.
- إذا كلمة المرور القديمة مستعملة بأي حساب ثاني، غيّرها هناك كمان.

## ملاحظات | Notes

- مفاتيح Firebase اللي بالكود (`apiKey` وغيرها) مش أسرار؛ هي بتعرف المشروع
  بس، والحماية الحقيقية من القواعد فوق.
- تسجيل الدخول صار بالبريد وكلمة المرور من صفحة الاستديو، والجلسة بتخلص
  لما تسكّر التبويب.
- الصور الجديدة بتنضغط بالمتصفح قبل الرفع (أقصى بعد 1600px) وبتتخزن بـ
  Firebase Storage، وحذفها من الموقع بيحذف الملف كمان.

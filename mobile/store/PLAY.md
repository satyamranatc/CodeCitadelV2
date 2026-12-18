# CodeCitadel on the Play Store

Everything the store page asks for. Pictures are in this folder. All names in them are made up.

## Steps

1. **Create the app** in Play Console: name CodeCitadel, English (India), App, Free. Google's declarations there are yours to accept.
2. **Use the key we already have.** In Test and release > App integrity > App signing, choose to use your own key before the first upload. Download the keystore with `npx eas-cli@latest credentials -p android` (profile `play`), and follow Google's steps to encrypt and upload it. If Google makes a new key instead, students who have our own file must uninstall it before they can install from the store.
3. **Fill in the page** with the text and answers below.
4. **Build**: `npx eas-cli@latest build -p android --profile play`, then download the `.aab`.
5. **Closed testing**: upload the `.aab`, add at least 12 testers by Gmail address, and send them the opt-in link. They must stay opted in for 14 days in a row.
6. **Apply for production** from the Dashboard. Google asks what the testers said and what changed.

Never put the keystore, its passwords or the reviewer's password in this repository. It is public.

## Store page

**App name** (30): CodeCitadel

**Short description** (80): Classes, exams, homework and practice for students of The Prime Step, Indore.

**Full description**

CodeCitadel is the online classroom of The Prime Step Computer Classes, Indore.

For students
- See what is due next, as soon as you open the app
- Read class posts and turn in homework
- Write timed exams. Your answers are kept on the phone if the internet drops
- See your marks, and a report card that brings everything together
- Solve coding problems, from your first print to functions
- Watch course lessons and carry on where you stopped
- Ask doubts and share what you built in the Community
- Get a reminder before an exam, and a notice when someone writes to you

For teachers
- Run your classes and take attendance
- Check homework and exams
- Post to your class

Community posts and photos are checked before they go up. You can report a post, reply or message, and block anyone.

You need an account, which is free to make. To see class work, join with the code from your teacher.

**App category**: Education. **Tags**: choose from Google's list, such as Education and Programming.
**Email**: the address you want students to see. **Website**: https://www.codecitadel.in
**Privacy policy**: https://www.codecitadel.in/privacy

**Pictures**: `icon-512.png`, `banner.png` (feature graphic), and the seven numbered screenshots in order.

## App content

| Question | Answer |
|---|---|
| Ads | No |
| App access | Some parts are restricted. Give the reviewer a student account with an email and password that needs no code by email or phone, already in a class with one open exam |
| Target age | 13-15, 16-17 and 18+. Don't choose under 13: Google's Families rules would then apply |
| News app, government app, financial features, health | No |
| Advertising ID | No |
| Account deletion address | https://www.codecitadel.in/delete-account |

**Content rating**: category is an ordinary app, not a social network or a game. Answer Yes to: people can interact, people can share content with each other, content can be reported, people can be blocked. Answer No to: shares location, digital purchases, violence, sex, gambling, drugs.

## Data safety

- Collects or shares data: **Yes**. Encrypted on the way: **Yes**. People can ask for deletion: **Yes**, at the address above.
- **Shared: No** for every type. The companies we use work for us, and Google doesn't count that as sharing.
- Processed only for a moment: **No** for every type.

| Type | Required? | Why |
|---|---|---|
| Name, email address, user IDs | Required | App functionality, account management |
| Photos | Optional | App functionality |
| Other in-app messages | Optional | App functionality |
| Other user-generated content (posts, answers, homework, code) | Required | App functionality |
| App interactions (lessons read, time spent, leaving an exam) | Required | App functionality, fraud prevention and security |
| Device or other IDs (the address for notifications) | Optional | App functionality |

Not collected by the app: location, contacts, phone number, payments, files, audio, crash logs. Speaking practice and resumes open on the website in the phone's browser.

Change this list, and `/privacy`, whenever the app starts to collect something new.

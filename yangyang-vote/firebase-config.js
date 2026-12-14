// ─────────────────────────────────────────────────────────────
//  Firebase 설정 (README의 "1. Firebase 준비" 참고)
//  Firebase 콘솔 → 프로젝트 설정 → 내 앱(웹) → SDK 설정의 값을 붙여넣으세요.
//  apiKey가 비어 있으면 "데모 모드"로 동작해요 (같은 브라우저 탭끼리만 연동).
// ─────────────────────────────────────────────────────────────
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyA53b4dRjrs7eh94ONRz3WHt4QQjrulHUA",
  authDomain: "ranking-system-3e349.firebaseapp.com",
  databaseURL: "https://ranking-system-3e349-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ranking-system-3e349",
  storageBucket: "ranking-system-3e349.firebasestorage.app",
  messagingSenderId: "603065295068",
  appId: "1:603065295068:web:2d0c03875985fca2705419",
  measurementId: "G-RWZKL0JZT6"
};

// 관리자 화면(admin.html) 입장 비밀번호. 비워두면 비밀번호 없이 열려요.
window.ADMIN_PIN = "0114";

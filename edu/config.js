/*
 * 공정위 신규자교육 앱 설정
 * - firebase 값이 비어 있으면 "체험 모드"로 동작합니다(이 브라우저에만 저장).
 * - Firebase 프로젝트를 만든 뒤 아래 값을 채우면 여러 사람이 함께 쓰는 실제 운영 모드가 됩니다.
 *   설정 방법은 README.md 를 보세요.
 */
window.EDU_CONFIG = {
  appTitle: "공정거래위원회 신규자교육",
  defaultCohort: 5,                 // 주소에 ?c= 가 없을 때의 기수
  demoAdminPassword: "admin",       // 체험 모드 관리자 비밀번호 (운영 모드에서는 Firebase 계정으로 로그인)
  maxFileMB: 10,                    // 과제 파일 최대 크기
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: ""
  }
};

# SONA 전시 확장

[수면과 유리 리본](expansion/hero.jpg) · [종이 전환](expansion/bridge.jpg) · [모바일 전환](expansion/mobile-bridge.jpg) · [작품 기록](expansion/archive.jpg) · [푸터](expansion/footer.jpg)

홈은 01번부터 번호순으로 열 편씩 보여 준다. 현재 01–08은 한 묶음이며 11번째 작품부터 전환 탭이 나타난다. 전체 기록은 8편, 제작자 4명이다. 공개 5편, 개발 중 1편, 개발이 중단된 미완성 프로토타입 2편으로 분류했다.

![팍!빙수와 Beat Factory](expansion/opened-05-06.jpg)
![BEATLINE과 RIFT SHIFT](expansion/opened-07-08.jpg)

## 실행 확인

[제출 폴더](https://drive.google.com/drive/folders/17GoBN3_Kn6n3CwUYNzF7c_IUGKuCdIt5)의 플레이 설명과 링크를 배포 화면에 대조했다. ZIP은 파일 정보만 확인했다. 갤러리 14장은 배포 사이트에서 직접 촬영했다.

| 상세 화면 | 데스크톱 Chrome에서 확인한 지점 | 미검증 |
| --- | --- | --- |
| [팍!빙수](expansion/bingsu.jpg) | 무한 모드 첫 주문에서 얼음을 갈고 시럽 단계 진입 | 스토리 완주, 가게 확장과 고용 |
| [Beat Factory](expansion/beat-factory.jpg) | Synth Pop, 드럼과 베이스 선택 후 예산과 잔여 일수 변화 | 발매와 정산 |
| [BEATLINE](expansion/beatline.jpg) | 내장 팍!빙수 BGM으로 노트 진행과 체력 변화 | 개인 MP3·WAV 불러오기 |
| [RIFT SHIFT](expansion/rift-shift.jpg) | 기본 3인 편성으로 첫 웨이브 전투와 체력 변화 | 후반 웨이브와 완주 |

Chrome 터치 에뮬레이션(390×844)에서 네 작품 모두 플레이 화면까지 진입했다. 실제 휴대폰이나 태블릿, WebGL을 끈 외부 게임 실행은 확인하지 않았다.

## 사이트 검증

- 타입 검사, 린트, 단위 테스트, 프로덕션 빌드 통과.
- [Chrome](expansion/chrome.json), [Firefox](expansion/firefox.json), [WebKit](expansion/webkit.json) 각각 253개 레이아웃 조합에서 오류 0건. [태블릿](expansion/tablet-fold.jpg) · [모바일 상세](expansion/mobile-detail.jpg) · [WebGL 차단](expansion/webgl-off.jpg)
- 검색, 제작자와 상태 필터, 정렬, 보기 전환, 뒤로 가기, 상세 직행, 관련 작품, 아홉 번째 작품 추가, 터치 복원, 모션 감소, WebGL 컨텍스트 복구를 확인했다. [탐색 기록](expansion/journeys.json)
- [로컬 Chrome 측정](expansion/performance.json)에서 61초간 포인터와 스크롤을 모의 입력했다. 3,661프레임의 중앙값은 59.88fps, 프레임 간격 95백분위는 16.7ms였다. 50ms 초과 프레임과 긴 작업은 없었다. 모바일 초기 전송량은 863,355바이트였다. 실제 방문자의 네트워크나 기기 성능을 나타내는 수치는 아니다.

프로덕션 미리보기(4173)와 개발 서버(5173)를 실행한 뒤 다음 명령으로 재검사한다.

```sh
npm run test:layout
ENGINE=webkit npm run test:layout
ENGINE=firefox npm run test:layout
node tests/expansion.mjs
node tests/registry.mjs
node tests/touch.mjs
EXTERNAL=1 npm run test:journeys
npm run test:performance
node tests/proofs.mjs
```

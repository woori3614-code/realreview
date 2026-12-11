# DB 설명

테이블과 컬럼, RLS 정책을 한 줄씩 설명한다. 모든 DB 변경은 `supabase/migrations/`에 파일로 남긴다.

| 순서 | 파일 | 내용 |
|---|---|---|
| 0001 | `0001_profiles_and_consents.sql` | profiles, consents, 가입 시 프로필 자동 생성 |
| 0002 | `0002_categories_and_targets.sql` | categories, targets, my_account_type() |
| 0003 | `0003_seed_categories.sql` | 분야 67개 데이터(시트에서 자동 생성) |
| 0004 | `0004_captures.sql` | captures 버킷·테이블, 파일 확인 트리거 |
| 0006 | `0006_reviews.sql` | reviews, review_features, review_followups, review_photos, 후기 함수 |
| 0005 | `0005_verifications.sql` | app_settings, verifications, verify_visit, tag_companions, targets.business_number |

## 테이블

### profiles (사용자)
| 컬럼 | 설명 |
|---|---|
| id | auth.users의 id와 같음 |
| nickname | 닉네임, 2~20자, 중복 불가 |
| phone_verified_at | 휴대폰 인증 시각(가입·인증 때 트리거가 자동 기록) |
| account_type | general(일반) / store(가게) / brand(브랜드) / expert(전문가) |
| country, region_sido, region_sigungu | 거주 나라·시도·시군구. 현지인·여행 중 판정용 |
| language, time_zone | 언어, 시간대(기본 ko, Asia/Seoul) |
| trust_score, trust_components | 신뢰 점수(0~5, null = 점수 없음)와 구성값. 서버만 계산 |
| sanction_level | 제재 단계 0~4 |
| optional_info | 선택 정보(별도 동의 뒤에만) |
| created_at, updated_at, deleted_at | 생성·수정·소프트 삭제 시각 |

### consents (동의 기록)
| 컬럼 | 설명 |
|---|---|
| user_id | 동의한 사용자 |
| consent_type | age14 / terms / privacy / location / sensitive / marketing |
| version | 동의한 약관 버전(`src/config/consents.js`의 CONSENT_VERSION) |
| agreed_at | 동의 시각(DB 서버 시각) |
| withdrawn_at | 철회 시각. 기록은 지우지 않는다 |

### categories (분야와 템플릿)
| 컬럼 | 설명 |
|---|---|
| id | 시트 순서(1~67) |
| parent_name, name | 대분류·세부 분야, `{"ko": "..."}` |
| features | 특징 항목 `[{key: "f01", label: {ko}}]`. key는 후기·평가에서 쓰므로 바꾸지 않는다 |
| auto_collect, verification_guide | 자동 수집·인증 방법 설명 |
| allowed_verifications | 허용 인증 유형(visit/receipt/invoice/reservation/transaction) |
| card_chips, page_aggregates | 검색 카드 칩, 대상 페이지 집계 항목 |
| followup_timing, store_mode | 이어 붙인 후기 시점, 스토어 방식 |
| legal_check, legal_reason | 법률 확인(required/recommended/none)과 이유 |
| is_open | 열림 여부. required 15개는 false |

### targets (후기 대상)
| 컬럼 | 설명 |
|---|---|
| kind | place/product/service/expert |
| category_id | 분야 |
| name, brand, model | 이름, 제품용 브랜드·모델 |
| country, currency, time_zone | 나라·통화·시간대(전달서 3장 전 세계 확장) |
| address, road_address, phone, latitude, longitude | 주소·전화·좌표(지도 API 공개 정보) |
| external_source, external_place_id | 장소 정보 출처와 ID. 둘을 합쳐 중복 불가 |
| map_visible, below_standard | 지도 노출·기준 미달(서버 계산) |
| owner_profile_id | 연결된 가게 계정(나중에) |
| created_by | 등록자(첫 발견자) |

### captures (앱 카메라 촬영본)
| 컬럼 | 설명 |
|---|---|
| captured_by | 촬영자 |
| storage_path | captures 버킷 경로 `<사용자 id>/<uuid>.jpg` |
| recorded_at | 서버 기록 시각. 트리거가 항상 now()로 덮어씀 |
| device_time | 폰 시각(이상 패턴 확인용) |
| latitude, longitude, location_accuracy_m, location_status | 촬영 순간 위치·정확도, 위치 실패 사유 |
| purpose | verification / review_photo / comment_evidence |
| target_id | 촬영한 대상(알면) |
| width, height | 사진 크기 |

### app_settings (서버 임시값)
| key | 값 | 설명 |
|---|---|---|
| visit_radius_m | 200 | 방문 인증 반경 |
| payment_capture_max_hours | 12 | 결제–촬영 시각 차이 |
| capture_max_age_minutes | 30 | 촬영 후 인증 신청까지 |
| impossible_speed_kmh | 300 | 이상 이동 속도 |

### verifications (인증)
| 컬럼 | 설명 |
|---|---|
| user_id, target_id | 인증한 사람, 대상 |
| type, level | visit(low) / receipt·invoice·reservation·transaction(high) / sponsored_app |
| capture_id | 촬영본(한 번만 사용) |
| status, fail_reason | passed/failed와 사유 코드 |
| distance_m | 촬영 위치와 대상 거리 |
| ocr_result | AI가 읽은 영수증 항목 |
| receipt_key_hash | sha256(사업자번호·승인번호·결제 일시·금액). 통과한 결제자 인증에서 중복 불가 |
| party_size, companion_of | 인원, 동행자 인증이면 결제자 인증 id |
| anomaly_flags | impossible_travel, device_time_mismatch 등 |

targets에 `business_number`(사업자번호) 추가: 첫 결제 인증 통과 때 자동 기록.

### reviews (후기)
| 컬럼 | 설명 |
|---|---|
| author_id, target_id | 작성자, 대상. 지우지 않은 후기는 둘을 합쳐 하나만 |
| verification_id | 근거 인증(한 인증으로 후기 하나) |
| rating, headline, body, pros, cons | 별점 1~5, 한 줄 평(2~60자), 본문, 장점, 단점(선택) |
| visit_info | visited_at·price_per_person(영수증), waiting_minutes(타이머), party_size, verification_level |
| is_sponsored | 협찬(2차) |
| is_local | 거주 시군구가 대상 주소에 있으면 true(현지인), 아니면 false(여행 중) |
| editable_until, locked_at | 수정 가능 기한(작성+10일), 평가로 잠긴 시각 |
| deleted_at | 소프트 삭제. 본문은 숨기고 평가·점수는 유지 |

review_features(review_id, feature_key, stance: pro/con/mention), review_followups(이어 붙인 후기, 점수 미반영), review_photos(후기 사진 = captures purpose review_photo).

## Storage
| 버킷 | 공개 | 규칙 |
|---|---|---|
| captures | 비공개 | JPEG만, 10MB 이하. 자기 폴더에만 올리고 읽기. 수정·삭제 없음 |

## RLS 정책
| 테이블 | 정책 | 설명 |
|---|---|---|
| profiles | profiles_select_active | 로그인한 사람은 삭제되지 않은 프로필을 볼 수 있다 |
| profiles | profiles_update_own | 자기 프로필만 수정. 열 권한으로 닉네임·지역·언어·선택 정보만 수정 가능 |
| profiles | (insert 없음) | 행은 가입 트리거(handle_new_user, security definer)만 만든다 |
| consents | consents_select_own | 자기 동의 기록만 본다 |
| consents | consents_insert_own | 자기 동의만 추가 |
| consents | consents_withdraw_own | 자기 동의의 withdrawn_at만 채울 수 있다(열 권한) |
| categories | categories_select_open | 누구나 열린 분야만 본다. 수정은 SQL Editor에서만 |
| targets | targets_select_active | 누구나 삭제되지 않은 대상을 본다 |
| targets | targets_insert_general | 일반 계정만 등록, 등록자는 본인. 수정·삭제는 사용자에게 없음 |
| captures | captures_insert_own | 본인 기록만. 트리거가 본인 폴더·실제 파일 존재를 확인 |
| captures | captures_select_own | 본인 촬영본만 본다(인증 판정은 나중에 서버가) |
| storage.objects | captures_upload_own_folder / captures_read_own_folder | captures 버킷의 자기 폴더만 |
| app_settings | app_settings_read | 누구나 읽기. 수정은 SQL Editor |
| verifications | verifications_select_own | 본인 인증만 본다. 쓰기는 verify_visit·tag_companions·receipt-verify(서비스 키)만 |
| reviews 외 3개 | *_select_active | 누구나 지워지지 않은 후기를 본다. 쓰기는 create_review·update_review·delete_review·add_review_followup 함수만 |
| captures | captures_select_review_photos | 후기에 붙은 사진 기록은 로그인한 누구나 |
| storage.objects | captures_read_review_photos | 후기 사진 파일은 로그인한 누구나 |

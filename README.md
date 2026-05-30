# YouTube Thumbnail Generator

React 기반 Next.js 앱입니다. 인물사진 1장과 필수 문구 최대 5개를 받아 OpenAI Image API로 유튜브 썸네일 후보 4개를 생성합니다.

## Setup

```bash
npm install
cp .env.example .env.local
```

`.env.local`에 OpenAI API 키를 넣습니다.

```bash
OPENAI_API_KEY=sk-proj-your-key
```

## Run

```bash
npm run dev
```

브라우저에서 `http://localhost:3000`을 엽니다.

## OpenAI Settings

기본값은 다음과 같습니다.

```bash
OPENAI_IMAGE_MODEL=gpt-image-2
OPENAI_IMAGE_SIZE=1536x864
```

`gpt-image-2`는 16:9에 가까운 `1536x864` 같은 임의 해상도를 지원합니다. 다른 이미지 모델을 쓰는 경우 해당 모델이 지원하는 크기로 `OPENAI_IMAGE_SIZE`를 바꾸세요.

## Notes

현재 구현은 요청한 1번 방식대로 문구 렌더링까지 이미지 모델에 맡깁니다. OpenAI 문서상 이미지 모델은 텍스트 렌더링이 개선되었지만 완벽하지 않을 수 있으므로 결과 후보의 문구 정확도는 화면에서 확인해야 합니다.

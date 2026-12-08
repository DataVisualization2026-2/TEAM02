# 갯녹음 대시보드(바다숲): HTML 한 장(index.html)을 nginx로 내보낸다. 글꼴·자료·스크립트는 모두 HTML 안에 있다.
# 만들기(이 폴더에서): docker build -t reef-dashboard .
# 실행: docker run --rm -p 8080:8080 reef-dashboard  → 브라우저에서 http://localhost:8080
# Google Cloud Run에 올릴 때는 linux/amd64로 만든다: docker buildx build --platform linux/amd64 -t 이미지주소 --push .
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html /usr/share/nginx/html/index.html
EXPOSE 8080

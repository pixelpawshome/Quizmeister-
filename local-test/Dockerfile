FROM node:22-alpine AS assets
WORKDIR /work
RUN npm pack --ignore-scripts --silent mqtt@5.10.1 && \
    tar -xzf mqtt-5.10.1.tgz package/dist/mqtt.min.js && \
    mv package/dist/mqtt.min.js /work/mqtt.min.js
COPY index.html /work/source.html
# Rewrite only the test image, and fail the build if a production endpoint remains.
RUN sed -e 's|https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js|/mqtt.min.js|' \
        -e 's|"wss://broker.emqx.io:8084/mqtt"|"ws://"+location.host+"/mqtt"|' \
        /work/source.html > /work/index.html && \
    grep -Fq 'src="/mqtt.min.js"' /work/index.html && \
    grep -Fq '"ws://"+location.host+"/mqtt"' /work/index.html && \
    ! grep -Eq 'broker\.emqx\.io|cdn\.jsdelivr\.net' /work/index.html

FROM nginx:1.28-alpine
COPY local-test/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=assets /work/index.html /work/mqtt.min.js /usr/share/nginx/html/

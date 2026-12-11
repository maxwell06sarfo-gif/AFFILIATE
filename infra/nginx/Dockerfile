FROM nginx:stable-alpine
COPY default.conf.template /etc/nginx/templates/default.conf.template
COPY 19-local-resolvers.envsh /docker-entrypoint.d/19-local-resolvers.envsh
RUN dos2unix /docker-entrypoint.d/19-local-resolvers.envsh /etc/nginx/templates/default.conf.template \
    && chmod +x /docker-entrypoint.d/19-local-resolvers.envsh
ENV PORT=8080 NGINX_ENVSUBST_FILTER="^(PORT|API_UPSTREAM|LOCAL_RESOLVERS)$"
EXPOSE 8080


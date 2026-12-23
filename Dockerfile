FROM node:24-slim
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8787 NEOFIT_DATA=/data
WORKDIR /app
COPY server/package.json server/package-lock.json server/
RUN cd server && npm ci --omit=dev --ignore-scripts && mkdir /data && chown node:node /data
COPY *.js *.css *.html manifest.webmanifest ./
COPY assets assets
COPY server/*.js server/
USER node
EXPOSE 8787
HEALTHCHECK --start-period=20s CMD ["node","-e","fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node","server/index.js"]

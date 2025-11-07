FROM node:20

WORKDIR /workspace

# Copiar todo el proyecto (monorepo)
COPY package*.json ./
COPY apps/api/package*.json ./apps/api/

# Instalar dependencias
RUN npm install --workspace=@cola/api

# Copiar código fuente
COPY apps/api ./apps/api

# Generar cliente de Prisma
WORKDIR /workspace/apps/api
RUN npx prisma generate

WORKDIR /workspace

EXPOSE 4000

CMD ["npm", "run", "dev:api"]

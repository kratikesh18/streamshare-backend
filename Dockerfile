# Use official Node.js LTS image
FROM node:20-alpine

RUN corepack enable

# Set working directory
WORKDIR /app

# Copy package.json and pnpm-lock.yaml
COPY package.json pnpm-lock.yaml ./

# Install pnpm
# RUN npm install -g pnpm

# Install dependencies
RUN pnpm install --frozen-lockfile 

# Copy the rest of the application code
COPY src ./src

# Build TypeScript (if needed)
# RUN pnpm run build || true

# Expose port (change if your app uses a different port)
EXPOSE 3000

# Start the application
CMD ["pnpm", "dev"]

# Video Player using NodeJS and Fastify
# Use Node.js LTS version
FROM node:20-alpine

LABEL name="Video Player using NodeJS and Fastify"
LABEL description="Fastify app to browse and stream local video files recursively"

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application files
COPY . .

# Expose the port the app runs on
EXPOSE 4000

# Set default environment variables
ENV PORT=4000
ENV ROOT_DIR=/videos

# Create the videos directory if it doesn't exist
RUN mkdir -p /videos

# Start the application
CMD ["node", "server.js"]


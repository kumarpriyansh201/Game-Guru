# GameGuru Backend Architecture

## Overview
This document outlines the backend structure for GameGuru, designed for production deployment with caching, user management, and game data persistence.

## Technology Stack
- **Runtime**: Node.js (v18+)
- **Framework**: Express.js
- **Database**: PostgreSQL
- **Caching**: Redis (optional, for high traffic)
- **Authentication**: JWT (JSON Web Tokens)
- **API**: RESTful API

## Database Schema

### Users Table
```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Games Table
```sql
CREATE TABLE games (
    id SERIAL PRIMARY KEY,
    rawg_id INT UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    rating DECIMAL(3, 2),
    image_url VARCHAR(512),
    release_date DATE,
    website VARCHAR(512),
    slug VARCHAR(255) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### User Favorites Table
```sql
CREATE TABLE user_favorites (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game_id INT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, game_id)
);
```

### User Preferences Table
```sql
CREATE TABLE user_preferences (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    genres JSONB,
    platforms JSONB,
    tags JSONB,
    min_rating DECIMAL(3, 2),
    sort_by VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Game Genres Table
```sql
CREATE TABLE genres (
    id SERIAL PRIMARY KEY,
    rawg_id INT UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Game Platforms Table
```sql
CREATE TABLE platforms (
    id SERIAL PRIMARY KEY,
    rawg_id INT UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Game Tags Table
```sql
CREATE TABLE tags (
    id SERIAL PRIMARY KEY,
    rawg_id INT UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Game-Genre Junction Table
```sql
CREATE TABLE game_genres (
    game_id INT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
    genre_id INT NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
    PRIMARY KEY (game_id, genre_id)
);
```

## API Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `POST /auth/refresh` - Refresh JWT token
- `POST /auth/logout` - Logout user

### Games
- `GET /api/games` - Get games (with filters)
- `GET /api/games/:id` - Get game details
- `GET /api/games/search` - Search games
- `GET /api/games/trending` - Get trending games
- `GET /api/games/recommendations` - Get personalized recommendations

### Favorites
- `GET /api/favorites` - Get user's favorite games
- `POST /api/favorites/:gameId` - Add game to favorites
- `DELETE /api/favorites/:gameId` - Remove game from favorites

### Preferences
- `GET /api/preferences` - Get user preferences
- `PUT /api/preferences` - Update user preferences

### Filters
- `GET /api/filters/genres` - Get all genres
- `GET /api/filters/platforms` - Get all platforms
- `GET /api/filters/tags` - Get all tags

## Environment Variables
```
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/gameguru
JWT_SECRET=your_jwt_secret_key
RAWG_API_KEY=your_rawg_api_key
NODE_ENV=development
REDIS_URL=redis://localhost:6379
```

## Performance Considerations

1. **Caching Strategy**
   - Cache RAWG API responses for 1 hour
   - Cache filter data (genres, platforms, tags) for 24 hours
   - Use Redis for session caching

2. **Database Optimization**
   - Add indexes on frequently queried columns (name, rating, release_date)
   - Use pagination for large result sets
   - Implement connection pooling

3. **API Rate Limiting**
   - Implement rate limiting to prevent abuse
   - Use token bucket algorithm
   - Limit: 100 requests per minute per user

4. **Query Optimization**
   - Use SELECT only needed columns
   - Implement eager loading for related data
   - Use connection pooling

## Deployment

### Docker Setup
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

### Docker Compose
```yaml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://gameguru:password@db:5432/gameguru
      - REDIS_URL=redis://cache:6379
    depends_on:
      - db
      - cache

  db:
    image: postgres:15
    environment:
      - POSTGRES_DB=gameguru
      - POSTGRES_USER=gameguru
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data

  cache:
    image: redis:7-alpine

volumes:
  postgres_data:
```

## Security Considerations

1. **Authentication**: Use JWT with secure expiration
2. **Password**: Hash passwords with bcrypt
3. **API Keys**: Store RAWG API key in environment variables
4. **CORS**: Enable CORS only for trusted origins
5. **Rate Limiting**: Prevent abuse with rate limiting
6. **SQL Injection**: Use parameterized queries
7. **Input Validation**: Validate all user inputs

## Future Enhancements

1. Social features (follow users, share recommendations)
2. Recommendation algorithm based on user behavior
3. Email notifications for new game releases
4. Multiplayer game matching
5. Game reviews and ratings
6. Community forums
7. Achievement tracking

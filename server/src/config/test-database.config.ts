import { DataSource, DataSourceOptions } from 'typeorm';
import { config as dotenvConfig } from 'dotenv';
import { User } from 'entities/user.entity';
import { Post } from 'entities/post.entity';
import { Block } from 'entities/block.entity';
import { LikeComment } from 'entities/like_comment.entity';
import { LikePost } from 'entities/like_post.entity';
import { Follower } from 'entities/folower.entity';
import { FollowRequest } from 'entities/follow_request.entity';
import { Story } from 'entities/story.entity';
import { Comment } from 'entities/comment.entity';
import { PostCategory } from 'entities/post_category.entity';
import { registerAs } from '@nestjs/config';

dotenvConfig({ path: '.env.test' });

export const configTest = {
  type: 'postgres',
  host: `${process.env.DATABASE_HOST}`,
  port: `${process.env.DATABASE_PORT}`,
  username: `${process.env.DATABASE_USERNAME}`,
  password: `${process.env.DATABASE_PASSWORD}`,
  database: `${process.env.DATABASE_NAME}`,
  autoLoadEntities: true,
  entities: [
    User,
    PostCategory,
    Post,
    Comment,
    Block,
    LikeComment,
    LikePost,
    Follower,
    FollowRequest,
    Story,
  ],
  synchronize: true,
  dropSchema: true,
};

export default registerAs('test', () => configTest);
export const connectionSource = new DataSource(configTest as DataSourceOptions);

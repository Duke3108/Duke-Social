import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { PostService } from './post.service';
import {
  CreatePostDto,
  type UpdatePostInput,
  type CreatePostInput,
  UpdatePostDto,
} from './dto/post.dto';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtGuard } from 'modules/auth/guards/jwt.guard';
import { FilesInterceptor } from '@nestjs/platform-express';
import { storage } from 'config/multer.config';
import { ZodValidationPipe } from 'common/decorators/zodValidationPipe';

@Controller('post')
export class PostController {
  constructor(private readonly postService: PostService) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  @UseInterceptors(FilesInterceptor('files', 10, { storage }))
  create(
    @Body(new ZodValidationPipe(CreatePostDto)) createPostDto: CreatePostInput,
    @Req() req,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.postService.create(req.user.id, createPostDto, files);
  }

  @Get()
  findAll() {
    return this.postService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.postService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdatePostDto)) updatePostDto: UpdatePostInput,
  ) {
    return this.postService.update(+id, updatePostDto);
  }

  @Delete('hide/:id')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  hidePost(@Param('id') id: number) {
    return this.postService.hidePost(id);
  }

  @Post('activate/:id')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  unhidePost(@Param('id') id: number) {
    return this.postService.activePost(id);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  remove(@Param('id') id: number) {
    return this.postService.remove(id);
  }

  @Post('like/:id')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  likePost(@Param('id') id: number, @Req() req) {
    return this.postService.likePost(id, req.user.id);
  }

  @Delete('like/:id')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  unlikePost(@Param('id') id: number, @Req() req) {
    return this.postService.unlikePost(id, req.user.id);
  }
}

import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { PostCategoryService } from './post-category.service';
import {
  CreatePostCategoryDto,
  UpdatePostCategoryDto,
  type UpdatePostCategoryInput,
  type CreatePostCategoryInput,
} from './dto/postCategory.dto';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtGuard } from 'modules/auth/guards/jwt.guard';
import { ZodValidationPipe } from 'common/decorators/zodValidationPipe';

@Controller('post-category')
export class PostCategoryController {
  constructor(private readonly postCategoryService: PostCategoryService) {}

  @ApiOperation({ summary: 'Tạo danh mục bài viết (Admin only)' })
  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  create(
    @Body(new ZodValidationPipe(CreatePostCategoryDto))
    createPostCategoryDto: CreatePostCategoryInput,
  ) {
    return this.postCategoryService.create(createPostCategoryDto);
  }

  @Get()
  findAll(@Query() query) {
    return this.postCategoryService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: number) {
    return this.postCategoryService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: number,
    @Body(new ZodValidationPipe(UpdatePostCategoryDto))
    updatePostCategoryDto: UpdatePostCategoryInput,
  ) {
    return this.postCategoryService.update(id, updatePostCategoryDto);
  }

  @Delete(':id')
  remove(@Param('id') id: number) {
    return this.postCategoryService.remove(id);
  }
}

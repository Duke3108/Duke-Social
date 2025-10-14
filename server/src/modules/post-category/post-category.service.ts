import { Injectable } from '@nestjs/common';
import {
  CreatePostCategoryInput,
  UpdatePostCategoryInput,
} from './dto/postCategory.dto';
import { GenericRepository } from '../../repositories/genericRepository';
import { PostCategory } from '../../entities/post_category.entity';
import { EntityManager } from 'typeorm';
import Helper from 'utils/helper';
import { CustomQuery } from 'common/types/query.type';

@Injectable()
export class PostCategoryService {
  private readonly postCategoryRepository: GenericRepository<PostCategory>;

  constructor(manager: EntityManager) {
    this.postCategoryRepository = new GenericRepository(PostCategory, manager);
  }

  async create(createPostCategoryDto: CreatePostCategoryInput) {
    const exsistingCategory = await this.postCategoryRepository.findOne({
      where: { name: createPostCategoryDto.name },
    });
    if (exsistingCategory) throw new Error('Category already exists');
    return await this.postCategoryRepository.create({
      ...createPostCategoryDto,
      slug: Helper.makeSlugFromString(createPostCategoryDto.name),
    });
  }

  async findAll(query: CustomQuery<PostCategory>) {
    return await this.postCategoryRepository.findMany(query);
  }

  async findOne(id: number) {
    return await this.postCategoryRepository.findById(id);
  }

  async update(id: number, updatePostCategoryDto: UpdatePostCategoryInput) {
    const exsistingCategory = await this.postCategoryRepository.findOne({
      where: { name: updatePostCategoryDto.name },
    });
    if (exsistingCategory) throw new Error('Category already exists');
    return await this.postCategoryRepository.update(id, {
      ...updatePostCategoryDto,
      slug: Helper.makeSlugFromString(updatePostCategoryDto.name!),
    });
  }

  async remove(id: number) {
    return await this.postCategoryRepository.delete(id);
  }
}

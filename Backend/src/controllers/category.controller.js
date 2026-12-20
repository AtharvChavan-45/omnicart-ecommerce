const categoryService = require('../services/category.service');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');

const getCategories = asyncHandler(async (req, res) => {
  const categories = await categoryService.getAllCategories();
  return sendSuccess(res, 200, 'Categories retrieved successfully', categories);
});

const getCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  try {
    const category = await categoryService.getCategoryById(id);
    return sendSuccess(res, 200, 'Category retrieved successfully', category);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const createCategory = asyncHandler(async (req, res) => {
  const { name, description, image_url, parent_id, is_active } = req.body;
  try {
    const category = await categoryService.createCategory({ name, description, image_url, parent_id, is_active });
    return sendSuccess(res, 201, 'Category created successfully', category);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  try {
    const category = await categoryService.updateCategory(id, req.body);
    return sendSuccess(res, 200, 'Category updated successfully', category);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  try {
    const result = await categoryService.deleteCategory(id);
    return sendSuccess(res, 200, 'Category deleted successfully', result);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

module.exports = {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory
};

const productService = require('../services/product.service');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');

const getProducts = asyncHandler(async (req, res) => {
  const result = await productService.getProducts(req.query);
  return sendSuccess(res, 200, 'Products retrieved successfully', result);
});

const getProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  try {
    const product = await productService.getProductById(id);
    return sendSuccess(res, 200, 'Product details retrieved successfully', product);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const createProduct = asyncHandler(async (req, res) => {
  try {
    const product = await productService.createProduct(req.body);
    return sendSuccess(res, 201, 'Product created successfully', product);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  try {
    const product = await productService.updateProduct(id, req.body);
    return sendSuccess(res, 200, 'Product updated successfully', product);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  try {
    const result = await productService.deleteProduct(id);
    return sendSuccess(res, 200, 'Product deleted successfully', result);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

module.exports = {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct
};

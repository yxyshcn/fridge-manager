const express = require('express');
const axios = require('axios');
const multer = require('multer');
const fs = require('fs');

const router = express.Router();

// 配置临时文件上传
const upload = multer({
  dest: 'uploads/temp/',
  limits: { fileSize: 5 * 1024 * 1024 }
});

// 千问3.7 Plus API配置（从环境变量读取）
const QWEN_API_KEY = process.env.QWEN_API_KEY;
const QWEN_API_URL = 'https://coding.dashscope.aliyuncs.com/v1/chat/completions';

// 去除 markdown 代码块标记
function cleanJsonResponse(content) {
  return content
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

// 食材识别 - 使用千问3.7 Plus视觉模型
router.post('/recognize', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: '请上传图片' });
    }

    const imagePath = req.file.path;
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');
    const mimeType = 'image/jpeg';

    // 调用千问3.7 Plus视觉API
    const response = await axios.post(
      QWEN_API_URL,
      {
        model: 'qwen3.7-plus',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${base64Image}`
                }
              },
              {
                type: 'text',
                text: '请识别这张图片中的食材。返回JSON格式：[{"name": "食材名称", "category": "分类", "confidence": 0.95}]。分类从以下选项中选择：蔬菜、水果、肉类、海鲜、蛋奶、饮料、主食、调味品、零食、其他。只返回JSON，不要其他文字。如果识别不出，返回空数组[]。'
              }
            ]
          }
        ],
        max_tokens: 500
      },
      {
        headers: {
          'Authorization': `Bearer ${QWEN_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 60000
      }
    );

    // 清理临时文件
    fs.unlinkSync(imagePath);

    // 解析返回结果
    let results = [];
    if (response.data && response.data.choices && response.data.choices[0]) {
      const rawContent = response.data.choices[0].message.content;
      const content = cleanJsonResponse(rawContent);
      
      try {
        results = JSON.parse(content);
      } catch (e) {
        console.error('解析失败，原始内容:', rawContent);
        results = [];
      }
    }

    res.json({ 
      success: true, 
      data: results,
      message: '识别成功'
    });
  } catch (error) {
    console.error('识别失败:', error.message);
    res.status(500).json({ 
      success: false, 
      error: '识别服务暂时不可用',
      details: error.message
    });
  }
});

// 小票OCR识别 - 使用千问3.7 Plus
router.post('/receipt', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: '请上传小票图片' });
    }

    const imagePath = req.file.path;
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');
    const mimeType = 'image/jpeg';

    // 调用千问3.7 Plus视觉API识别小票
    const response = await axios.post(
      QWEN_API_URL,
      {
        model: 'qwen3.7-plus',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${base64Image}`
                }
              },
              {
                type: 'text',
                text: '请识别这张小票/购物清单中的商品。返回JSON格式：[{"name": "商品名称", "quantity": 数量}]。只返回JSON，不要其他文字。如果识别不出，返回空数组[]。'
              }
            ]
          }
        ],
        max_tokens: 1000
      },
      {
        headers: {
          'Authorization': `Bearer ${QWEN_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 60000
      }
    );

    // 清理临时文件
    fs.unlinkSync(imagePath);

    // 解析返回结果
    let items = [];
    if (response.data && response.data.choices && response.data.choices[0]) {
      const rawContent = response.data.choices[0].message.content;
      const content = cleanJsonResponse(rawContent);
      
      try {
        items = JSON.parse(content);
      } catch (e) {
        console.error('解析失败，原始内容:', rawContent);
        items = [];
      }
    }

    res.json({ 
      success: true, 
      data: items,
      message: '识别成功'
    });
  } catch (error) {
    console.error('小票识别失败:', error.message);
    res.status(500).json({ 
      success: false, 
      error: '小票识别服务暂时不可用',
      details: error.message
    });
  }
});

module.exports = router;

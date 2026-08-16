const axios = require('axios');
const fs = require('fs');

async function test() {
  // 用一张小测试图片（1x1红色像素的JPEG）
  const testImage = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////2wBDAf//////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwA=','base64');
  const base64 = testImage.toString('base64');
  
  try {
    const res = await axios.post(
      'https://coding.dashscope.aliyuncs.com/v1/chat/completions',
      {
        model: 'qwen3.7-plus',
        messages: [{
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + base64 } },
            { type: 'text', text: '这张图片里有什么？' }
          ]
        }],
        max_tokens: 100
      },
      {
        headers: {
          'Authorization': 'Bearer sk-sp-...d9d6',
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    );
    console.log('SUCCESS:', JSON.stringify(res.data).substring(0, 500));
  } catch (e) {
    console.log('ERROR:', e.response ? JSON.stringify(e.response.data) : e.message);
  }
}
test();

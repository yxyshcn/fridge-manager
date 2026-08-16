<template>
  <div class="add-food-view">
    <h1>添加食材</h1>
    
    <!-- 添加方式选择 -->
    <div class="add-methods">
      <button @click="showCamera" class="method-btn" :class="{active: currentMethod === 'camera'}">
        <span class="icon">📷</span>
        <span>拍照识别</span>
      </button>
      <button @click="showBarcode" class="method-btn" :class="{active: currentMethod === 'barcode'}">
        <span class="icon">📊</span>
        <span>扫条码</span>
      </button>
      <button @click="showManual" class="method-btn" :class="{active: currentMethod === 'manual'}">
        <span class="icon">✏️</span>
        <span>手动添加</span>
      </button>
    </div>

    <!-- 拍照识别界面 -->
    <div v-if="currentMethod === 'camera'" class="camera-section">
      <div class="camera-container">
        <video v-if="!capturedImage" ref="videoRef" autoplay playsinline muted></video>
        <img v-else :src="capturedImage" alt="拍摄的食材" />
      </div>
      <div v-if="cameraError" class="camera-error">
        <p>📷 {{ cameraError }}</p>
        <button @click="startCamera" class="btn-retry">重试</button>
      </div>
      <div class="camera-controls">
        <button v-if="!capturedImage && !cameraError" @click="takePhoto" class="btn-primary">
          📸 拍照
        </button>
        <template v-else-if="capturedImage">
          <button @click="retakePhoto" class="btn-secondary">🔄 重拍</button>
          <button @click="recognizeFood" class="btn-primary" :disabled="recognizing">
            {{ recognizing ? '识别中...' : '🔍 识别食材' }}
          </button>
        </template>
      </div>
      
      <!-- 识别结果 -->
      <div v-if="recognitionResults.length > 0" class="recognition-results">
        <h3>识别结果</h3>
        <div v-for="result in recognitionResults" :key="result.name" class="result-item">
          <span>{{ result.name }}</span>
          <span class="confidence">{{ Math.round(result.confidence * 100) }}%</span>
          <button @click="selectRecognition(result)" class="btn-small">选择</button>
        </div>
      </div>
    </div>

    <!-- 条码扫描界面 -->
    <div v-if="currentMethod === 'barcode'" class="barcode-section">
      <div id="barcode-reader" class="barcode-container"></div>
      <div v-if="barcodeError" class="camera-error">
        <p>📊 {{ barcodeError }}</p>
        <button @click="startBarcodeScanner" class="btn-retry">重试</button>
      </div>
      <div v-if="lastBarcode" class="barcode-result">
        <p>📦 条码: <strong>{{ lastBarcode }}</strong></p>
      </div>
      <div class="camera-controls">
        <button @click="startBarcodeScanner" class="btn-secondary">🔄 重新扫描</button>
      </div>
    </div>

    <!-- 手动添加表单 -->
    <div v-if="currentMethod === 'manual' || selectedRecognition" class="form-section">
      <form @submit.prevent="submitFood">
        <div class="form-group">
          <label>食材名称 *</label>
          <input v-model="formData.name" type="text" required placeholder="例如：西红柿" />
        </div>

        <div class="form-group">
          <label>分类</label>
          <select v-model="formData.category_id">
            <option value="">选择分类</option>
            <option v-for="cat in store.categories" :key="cat.id" :value="cat.id">
              {{ cat.icon }} {{ cat.name }}
            </option>
          </select>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>数量 *</label>
            <input v-model="formData.quantity" type="number" step="0.1" min="0.1" required />
          </div>
          <div class="form-group">
            <label>单位</label>
            <select v-model="formData.unit">
              <option value="个">个</option>
              <option value="斤">斤</option>
              <option value="kg">kg</option>
              <option value="包">包</option>
              <option value="盒">盒</option>
              <option value="瓶">瓶</option>
              <option value="袋">袋</option>
            </select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>购入日期</label>
            <input v-model="formData.purchase_date" type="date" />
          </div>
          <div class="form-group">
            <label>过期日期</label>
            <input v-model="formData.expiry_date" type="date" />
          </div>
        </div>

        <div class="form-group">
          <label>存放位置</label>
          <select v-model="formData.storage_location">
            <option value="冰箱冷藏">冰箱冷藏</option>
            <option value="冰箱冷冻">冰箱冷冻</option>
            <option value="保鲜层">保鲜层</option>
            <option value="蔬果抽屉">蔬果抽屉</option>
            <option value="门架">门架</option>
            <option value="其他">其他</option>
          </select>
        </div>

        <div class="form-group">
          <label>备注</label>
          <textarea v-model="formData.notes" placeholder="可选备注信息"></textarea>
        </div>

        <button type="submit" class="btn-submit" :disabled="submitting">
          {{ submitting ? '添加中...' : '添加食材' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useFoodStore } from '../stores/food'
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'

const router = useRouter()
const store = useFoodStore()

const currentMethod = ref('manual')
const videoRef = ref(null)
const capturedImage = ref(null)
const recognizing = ref(false)
const recognitionResults = ref([])
const selectedRecognition = ref(null)
const submitting = ref(false)
const cameraError = ref('')
const barcodeError = ref('')
const lastBarcode = ref('')
let mediaStream = null
let html5Qrcode = null

const formData = ref({
  name: '',
  category_id: '',
  quantity: 1,
  unit: '个',
  purchase_date: new Date().toISOString().split('T')[0],
  expiry_date: '',
  storage_location: '冰箱冷藏',
  notes: ''
})

function showCamera() {
  stopBarcodeScanner()
  currentMethod.value = 'camera'
  selectedRecognition.value = null
  capturedImage.value = null
  cameraError.value = ''
  // 关键修复：用 nextTick 等待 DOM 更新后再启动摄像头
  nextTick(() => {
    startCamera()
  })
}

function showBarcode() {
  stopCamera()
  currentMethod.value = 'barcode'
  selectedRecognition.value = null
  barcodeError.value = ''
  lastBarcode.value = ''
  nextTick(() => {
    startBarcodeScanner()
  })
}

function showManual() {
  stopCamera()
  stopBarcodeScanner()
  currentMethod.value = 'manual'
  selectedRecognition.value = null
}

async function startCamera() {
  cameraError.value = ''
  try {
    // 先检查是否有摄像头
    const devices = await navigator.mediaDevices.enumerateDevices()
    const cameras = devices.filter(d => d.kind === 'videoinput')
    if (cameras.length === 0) {
      cameraError.value = '未检测到摄像头设备'
      return
    }
    
    // 优先使用后置摄像头
    const constraints = {
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      }
    }
    
    mediaStream = await navigator.mediaDevices.getUserMedia(constraints)
    
    // 确保 videoRef 存在
    if (videoRef.value) {
      videoRef.value.srcObject = mediaStream
      // 确保视频播放
      await videoRef.value.play().catch(() => {})
    } else {
      cameraError.value = '视频组件未就绪，请重试'
      stopCamera()
    }
  } catch (error) {
    console.error('Camera error:', error)
    if (error.name === 'NotAllowedError') {
      cameraError.value = '摄像头权限被拒绝，请在浏览器设置中允许'
    } else if (error.name === 'NotFoundError') {
      cameraError.value = '未找到摄像头设备'
    } else if (error.name === 'NotReadableError') {
      cameraError.value = '摄像头被其他程序占用'
    } else {
      cameraError.value = '摄像头错误：' + error.message
    }
    stopCamera()
  }
}

function stopCamera() {
  if (mediaStream) {
    mediaStream.getTracks().forEach(track => track.stop())
    mediaStream = null
  }
  if (videoRef.value) {
    videoRef.value.srcObject = null
  }
}

function takePhoto() {
  const video = videoRef.value
  if (!video || video.videoWidth === 0) {
    cameraError.value = '摄像头未就绪，请稍后再试'
    return
  }
  const canvas = document.createElement('canvas')
  canvas.width = video.videoWidth
  canvas.height = video.videoHeight
  const ctx = canvas.getContext('2d')
  ctx.drawImage(video, 0, 0)
  capturedImage.value = canvas.toDataURL('image/jpeg', 0.8)
  stopCamera()
}

function retakePhoto() {
  capturedImage.value = null
  recognitionResults.value = []
  cameraError.value = ''
  nextTick(() => {
    startCamera()
  })
}

async function recognizeFood() {
  if (!capturedImage.value) return
  
  recognizing.value = true
  try {
    const response = await fetch(capturedImage.value)
    const blob = await response.blob()
    const file = new File([blob], 'food.jpg', { type: 'image/jpeg' })
    
    const result = await store.recognizeFood(file)
    if (result.success && result.data) {
      recognitionResults.value = result.data
    } else {
      alert('识别失败：' + (result.error || '未知错误'))
    }
  } catch (error) {
    alert('识别失败：' + error.message)
  } finally {
    recognizing.value = false
  }
}

function selectRecognition(result) {
  selectedRecognition.value = result
  formData.value.name = result.name
  
  // 自动匹配分类
  if (result.category) {
    const categoryMap = {
      '蔬菜': 1, '水果': 2, '肉类': 3, '海鲜': 4,
      '蛋奶': 5, '饮料': 9, '主食': 6, '调味品': 7,
      '零食': 8, '其他': 10
    }
    const catId = categoryMap[result.category]
    if (catId) {
      formData.value.category_id = catId
    }
  }
  
  currentMethod.value = 'manual'
  stopCamera()
}

// === 条码扫描 ===
async function startBarcodeScanner() {
  barcodeError.value = ''
  lastBarcode.value = ''
  
  // 清理之前的扫描器
  await stopBarcodeScanner()
  
  try {
    console.log('Initializing barcode scanner...')
    
    html5Qrcode = new Html5Qrcode('barcode-reader', {
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.UPC_E,
        Html5QrcodeSupportedFormats.CODE_128,
        Html5QrcodeSupportedFormats.CODE_39,
        Html5QrcodeSupportedFormats.QR_CODE,
      ],
      verbose: true  // 开启详细日志
    })
    
    const config = {
      fps: 10,
      qrbox: { width: 250, height: 150 },  // 明确的扫描框大小
      aspectRatio: 1.777778,
    }
    
    console.log('Starting barcode scanner with config:', config)
    
    await html5Qrcode.start(
      { facingMode: 'environment' },
      config,
      // 成功回调
      (decodedText) => {
        console.log('Barcode detected:', decodedText)
        lastBarcode.value = decodedText
        // 扫到后停止扫描器
        stopBarcodeScanner()
      },
      // 错误回调（每次扫描失败都会触发）
      (errorMessage) => {
        // 只在调试时输出，避免刷屏
        // console.log('Scan attempt:', errorMessage)
      }
    )
    
    console.log('Barcode scanner started successfully')
  } catch (error) {
    console.error('Barcode scanner error:', error)
    if (error.name === 'NotAllowedError') {
      barcodeError.value = '摄像头权限被拒绝，请在浏览器设置中允许'
    } else if (error.name === 'NotFoundError') {
      barcodeError.value = '未找到摄像头设备'
    } else if (error.name === 'NotReadableError') {
      barcodeError.value = '摄像头被其他程序占用'
    } else {
      barcodeError.value = '条码扫描器启动失败：' + error.message
    }
  }
}

async function stopBarcodeScanner() {
  if (html5Qrcode) {
    try {
      if (html5Qrcode.isScanning) {
        await html5Qrcode.stop()
      }
    } catch (e) {
      // ignore
    }
    html5Qrcode = null
  }
}

async function submitFood() {
  if (!formData.value.name) {
    alert('请输入食材名称')
    return
  }

  submitting.value = true
  try {
    await store.addFood(formData.value)
    alert('添加成功！')
    router.push('/')
  } catch (error) {
    alert('添加失败：' + error.message)
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  // 默认不启动任何功能
})

onUnmounted(() => {
  stopCamera()
  stopBarcodeScanner()
})
</script>

<style scoped>
.add-food-view {
  padding-bottom: 2rem;
}

h1 {
  font-size: 1.5rem;
  margin-bottom: 1.5rem;
  color: #333;
}

.add-methods {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
}

.method-btn {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 1rem;
  border: 2px solid #e0e0e0;
  border-radius: 12px;
  background: white;
  cursor: pointer;
  transition: all 0.3s;
}

.method-btn:hover,
.method-btn.active {
  border-color: #4CAF50;
  background: #f1f8f4;
}

.method-btn .icon {
  font-size: 2rem;
}

.camera-section,
.barcode-section {
  background: white;
  border-radius: 12px;
  padding: 1rem;
  margin-bottom: 1.5rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.camera-container,
.barcode-container {
  width: 100%;
  aspect-ratio: 4/3;
  background: #000;
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 1rem;
}

.camera-container video,
.camera-container img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.camera-error {
  text-align: center;
  padding: 1rem;
  background: #fff3cd;
  border-radius: 8px;
  margin-bottom: 1rem;
  color: #856404;
}

.camera-error .btn-retry {
  margin-top: 0.5rem;
  padding: 0.5rem 1rem;
  background: #ffc107;
  color: #856404;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}

.barcode-result {
  text-align: center;
  padding: 1rem;
  background: #d4edda;
  border-radius: 8px;
  margin-bottom: 1rem;
  color: #155724;
}

.camera-controls {
  display: flex;
  gap: 0.5rem;
  justify-content: center;
}

.btn-primary,
.btn-secondary,
.btn-small {
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 20px;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-primary {
  background: #4CAF50;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #45a049;
}

.btn-primary:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.btn-secondary {
  background: #f0f0f0;
  color: #666;
}

.btn-secondary:hover {
  background: #e0e0e0;
}

.btn-small {
  padding: 0.25rem 0.75rem;
  font-size: 0.85rem;
  background: #4CAF50;
  color: white;
}

.recognition-results {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #e0e0e0;
}

.recognition-results h3 {
  font-size: 1rem;
  margin-bottom: 0.75rem;
  color: #333;
}

.result-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem;
  background: #f9f9f9;
  border-radius: 8px;
  margin-bottom: 0.5rem;
}

.result-item span:first-child {
  flex: 1;
  font-weight: 500;
}

.confidence {
  color: #4CAF50;
  font-size: 0.9rem;
}

.form-section {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #333;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 1rem;
  box-sizing: border-box;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #4CAF50;
}

.form-group textarea {
  resize: vertical;
  min-height: 80px;
}

.form-row {
  display: flex;
  gap: 1rem;
}

.form-row .form-group {
  flex: 1;
}

.btn-submit {
  width: 100%;
  padding: 1rem;
  background: #4CAF50;
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 1.1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
  margin-top: 1rem;
}

.btn-submit:hover:not(:disabled) {
  background: #45a049;
}

.btn-submit:disabled {
  background: #ccc;
  cursor: not-allowed;
}
</style>

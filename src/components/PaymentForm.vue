<template>
  <div class="payment-form-container">
    <h2>🔒 3D Secure Payment</h2>
    <p class="subtitle">Secure payment processing with device fingerprinting and 3DS 2.0</p>

    <form @submit.prevent="handleSubmit">
      <!-- Card Information -->
      <div class="form-section">
        <h3>💳 Card Information</h3>

        <div class="form-group">
          <label for="cardNumber">Card Number</label>
          <input id="cardNumber" v-model="formData.cardNumber" type="text" maxlength="16" placeholder="1234567890123456"
            required />
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="expiryMonth">Expiry Month</label>
            <input id="expiryMonth" v-model="formData.expiryMonth" type="text" maxlength="2" placeholder="MM"
              required />
          </div>

          <div class="form-group">
            <label for="expiryYear">Expiry Year</label>
            <input id="expiryYear" v-model="formData.expiryYear" type="text" maxlength="4" placeholder="YYYY"
              required />
          </div>

          <div class="form-group">
            <label for="securityCode">CVV</label>
            <input id="securityCode" v-model="formData.securityCode" type="text" maxlength="4" placeholder="123"
              required />
          </div>
        </div>
      </div>

      <!-- Payment Details -->
      <div class="form-section">
        <h3>💰 Payment Details</h3>

        <div class="form-row">
          <div class="form-group">
            <label for="amount">Amount</label>
            <input id="amount" v-model="formData.amount" type="number" step="0.01" min="1" required />
          </div>

          <div class="form-group">
            <label for="currency">Currency</label>
            <select id="currency" v-model="formData.currency" required>
              <option value="TZS">TZS - Tanzanian Shilling</option>
              <option value="USD">USD - US Dollar</option>
              <option value="EUR">EUR - Euro</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Customer Information -->
      <div class="form-section">
        <h3>👤 Customer Information</h3>

        <div class="form-row">
          <div class="form-group">
            <label for="firstName">First Name</label>
            <input id="firstName" v-model="formData.firstName" type="text" required />
          </div>

          <div class="form-group">
            <label for="lastName">Last Name</label>
            <input id="lastName" v-model="formData.lastName" type="text" required />
          </div>
        </div>

        <div class="form-group">
          <label for="email">Email</label>
          <input id="email" v-model="formData.email" type="email" required />
        </div>

        <div class="form-group">
          <label for="address">Address</label>
          <input id="address" v-model="formData.address" type="text" required />
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="city">City</label>
            <input id="city" v-model="formData.city" type="text" required />
          </div>

          <div class="form-group">
            <label for="state">State</label>
            <input id="state" v-model="formData.state" type="text" required />
          </div>

          <div class="form-group">
            <label for="postalCode">Postal Code</label>
            <input id="postalCode" v-model="formData.postalCode" type="text" required />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="country">Country Code</label>
            <input id="country" v-model="formData.country" type="text" maxlength="2" placeholder="TZ" required />
          </div>

          <div class="form-group">
            <label for="phone">Phone</label>
            <input id="phone" v-model="formData.phone" type="tel" required />
          </div>
        </div>
      </div>

      <!-- Submit Button -->
      <button type="submit" :disabled="loading" class="submit-button">
        <span v-if="!loading">💳 Pay Now</span>
        <span v-else>⏳ {{ statusMessage || 'Processing...' }}</span>
      </button>
    </form>

    <!-- Loading Overlay with Progress -->
    <div v-if="loading" class="loading-overlay">
      <div class="loading-card">
        <div class="loading-spinner"></div>
        <div class="loading-status">
          <p class="status-text">{{ statusMessage || 'Processing your payment...' }}</p>
          <div class="status-steps">
            <div class="step" :class="{ active: step >= 1, complete: step > 1 }">
              <span class="step-icon">{{ step > 1 ? '✓' : '1' }}</span>
              <span class="step-label">Setup</span>
            </div>
            <div class="step" :class="{ active: step >= 2, complete: step > 2 }">
              <span class="step-icon">{{ step > 2 ? '✓' : '2' }}</span>
              <span class="step-label">Device Data</span>
            </div>
            <div class="step" :class="{ active: step >= 3, complete: step > 3 }">
              <span class="step-icon">{{ step > 3 ? '✓' : '3' }}</span>
              <span class="step-label">Enroll</span>
            </div>
            <div class="step" :class="{ active: step >= 4, complete: step > 4 }">
              <span class="step-icon">{{ step > 4 ? '✓' : '4' }}</span>
              <span class="step-label">Authenticate</span>
            </div>
            <div class="step" :class="{ active: step >= 5, complete: step > 5 }">
              <span class="step-icon">{{ step > 5 ? '✓' : '5' }}</span>
              <span class="step-label">Payment</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Error Message -->
    <div v-if="error" class="alert alert-error">
      <div class="alert-icon">❌</div>
      <div class="alert-content">
        <strong>Payment Failed</strong>
        <p>{{ error }}</p>
      </div>
      <button @click="reset" class="alert-close">×</button>
    </div>

    <!-- Success Message -->
    <div v-if="result" class="alert alert-success">
      <div class="alert-icon">✅</div>
      <div class="alert-content">
        <strong>Payment Successful!</strong>
        <div class="result-details">
          <div class="result-row">
            <span class="result-label">Transaction ID:</span>
            <span class="result-value">{{ result.transaction_id }}</span>
          </div>
          <div class="result-row">
            <span class="result-label">Amount:</span>
            <span class="result-value">{{ result.amount }} {{ result.currency }}</span>
          </div>
          <div class="result-row">
            <span class="result-label">Status:</span>
            <span class="result-value status-badge">{{ result.status }}</span>
          </div>
          <div v-if="result.authorization_code" class="result-row">
            <span class="result-label">Auth Code:</span>
            <span class="result-value">{{ result.authorization_code }}</span>
          </div>
          <div class="result-row">
            <span class="result-label">Card:</span>
            <span class="result-value">{{ result.card_type }} •••• {{ result.card_last_four }}</span>
          </div>
        </div>
      </div>
      <button @click="reset" class="alert-close">×</button>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { usePayment } from '../composables/usePayment'

const { loading, statusMessage, result, error, processPaymentWith3DS, reset } = usePayment()
const step = ref(0)

const formData = reactive({
  cardNumber: '',
  expiryMonth: '',
  expiryYear: '',
  securityCode: '',
  amount: 500.00,
  currency: 'TZS',
  subMerchantId: 'SUB-TZ-001',
  firstName: 'Amani',
  lastName: 'Mwangi',
  email: 'test@example.com',
  address: 'Plot 123 Kinondoni Road',
  city: 'Dar es Salaam',
  state: 'Dar es Salaam',
  postalCode: '11000',
  country: 'TZ',
  phone: '255712345678',
})

const handleSubmit = async () => {
  step.value = 0
  try {
    await processPaymentWith3DS(formData, (currentStep) => {
      step.value = currentStep
    })
  } catch (err) {
    console.error('Payment failed:', err)
  }
}
</script>

<style scoped>
.payment-form-container {
  background: white;
  border-radius: 16px;
  padding: 40px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  max-width: 800px;
  margin: 0 auto;
}

.payment-form-container h2 {
  margin-bottom: 10px;
  color: #1f2937;
  font-size: 28px;
  text-align: center;
}

.subtitle {
  text-align: center;
  color: #6b7280;
  margin-bottom: 30px;
  font-size: 14px;
}

.form-section {
  margin-bottom: 35px;
}

.form-section h3 {
  margin-bottom: 20px;
  color: #4f46e5;
  font-size: 18px;
  border-bottom: 2px solid #e5e7eb;
  padding-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  color: #374151;
  font-weight: 500;
  font-size: 14px;
}

.form-group input,
.form-group select {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  font-size: 16px;
  transition: all 0.3s;
  background: #f9fafb;
}

.form-group input:focus,
.form-group select:focus {
  outline: none;
  border-color: #4f46e5;
  background: white;
  box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
}

.form-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 15px;
}

.submit-button {
  width: 100%;
  padding: 16px;
  background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3);
}

.submit-button:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(79, 70, 229, 0.4);
}

.submit-button:disabled {
  background: #9ca3af;
  cursor: not-allowed;
  transform: none;
}

.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.loading-card {
  background: white;
  border-radius: 16px;
  padding: 40px;
  max-width: 500px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.loading-spinner {
  width: 60px;
  height: 60px;
  border: 6px solid #f3f4f6;
  border-top: 6px solid #4f46e5;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 30px;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }

  100% {
    transform: rotate(360deg);
  }
}

.loading-status {
  text-align: center;
}

.status-text {
  color: #1f2937;
  font-size: 18px;
  font-weight: 500;
  margin-bottom: 30px;
}

.status-steps {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  opacity: 0.3;
  transition: all 0.3s;
  flex: 1;
}

.step.active {
  opacity: 1;
}

.step.complete {
  opacity: 0.7;
}

.step-icon {
  width: 45px;
  height: 45px;
  border-radius: 50%;
  background: #e5e7eb;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 18px;
  color: #6b7280;
  transition: all 0.3s;
}

.step.active .step-icon {
  background: #4f46e5;
  color: white;
  transform: scale(1.1);
  box-shadow: 0 4px 12px rgba(79, 70, 229, 0.4);
}

.step.complete .step-icon {
  background: #10b981;
  color: white;
}

.step-label {
  font-size: 12px;
  color: #6b7280;
  font-weight: 500;
}

.step.active .step-label {
  color: #4f46e5;
}

.alert {
  margin-top: 30px;
  padding: 20px;
  border-radius: 12px;
  border-left: 4px solid;
  position: relative;
  display: flex;
  gap: 15px;
  align-items: flex-start;
  animation: slideIn 0.3s ease-out;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.alert-error {
  background: #fef2f2;
  border-color: #dc2626;
}

.alert-success {
  background: #f0fdf4;
  border-color: #16a34a;
}

.alert-icon {
  font-size: 24px;
  flex-shrink: 0;
}

.alert-content {
  flex: 1;
}

.alert-content strong {
  display: block;
  margin-bottom: 8px;
  font-size: 18px;
  color: #1f2937;
}

.alert-content p {
  color: #6b7280;
  margin: 0;
}

.alert-close {
  position: absolute;
  top: 15px;
  right: 15px;
  background: none;
  border: none;
  font-size: 28px;
  cursor: pointer;
  color: #9ca3af;
  transition: color 0.3s;
  line-height: 1;
}

.alert-close:hover {
  color: #1f2937;
}

.result-details {
  margin-top: 15px;
  background: rgba(0, 0, 0, 0.03);
  border-radius: 8px;
  padding: 15px;
}

.result-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
}

.result-row:last-child {
  border-bottom: none;
}

.result-label {
  font-weight: 500;
  color: #6b7280;
  font-size: 14px;
}

.result-value {
  font-weight: 600;
  color: #1f2937;
  font-size: 14px;
}

.status-badge {
  background: #10b981;
  color: white;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
}

@media (max-width: 768px) {
  .payment-form-container {
    padding: 25px;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .status-steps {
    flex-direction: column;
    gap: 15px;
  }

  .step {
    flex-direction: row;
    width: 100%;
    justify-content: flex-start;
  }
}
</style>
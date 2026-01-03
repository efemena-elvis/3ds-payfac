import { ref } from 'vue'
import threeDSService from '../services/threeds'

export function usePayment() {
    const loading = ref(false)
    const statusMessage = ref('')
    const result = ref(null)
    const error = ref(null)

    const processPaymentWith3DS = async (formData, onStepChange) => {
        loading.value = true
        error.value = null
        result.value = null
        statusMessage.value = ''

        try {
            const paymentData = {
                cardNumber: formData.cardNumber,
                expiryMonth: formData.expiryMonth,
                expiryYear: formData.expiryYear,
                securityCode: formData.securityCode,
                amount: parseFloat(formData.amount),
                currency: formData.currency,
                subMerchantId: formData.subMerchantId,
                customerInfo: {
                    firstName: formData.firstName,
                    lastName: formData.lastName,
                    email: formData.email,
                    address1: formData.address,
                    locality: formData.city,
                    administrativeArea: formData.state,
                    postalCode: formData.postalCode,
                    country: formData.country,
                    phoneNumber: formData.phone,
                },
            }

            onStepChange?.(1)
            statusMessage.value = 'Starting 3DS authentication...'

            const authResult = await threeDSService.complete3DSFlow(
                paymentData,
                (status) => {
                    statusMessage.value = status
                    if (status.includes('Setup') || status.includes('Setting')) {
                        onStepChange?.(1)
                    } else if (status.includes('device') || status.includes('fingerprint')) {
                        onStepChange?.(2)
                    } else if (status.includes('Enroll')) {
                        onStepChange?.(3)
                    } else if (status.includes('Challenge') || status.includes('Frictionless') || status.includes('OTP')) {
                        onStepChange?.(4)
                    }
                }
            )

            if (!authResult.authentication_successful) {
                throw new Error(`Authentication failed: ${authResult.status}`)
            }

            onStepChange?.(5)
            statusMessage.value = 'Processing payment...'

            const paymentResult = await threeDSService.processPayment(
                paymentData,
                authResult
            )

            result.value = paymentResult
            statusMessage.value = 'Payment processed successfully!'

            return paymentResult

        } catch (err) {
            console.error('Payment Error:', err)
            error.value = err.message || 'Payment failed'
            statusMessage.value = 'Payment failed'
            throw err
        } finally {
            loading.value = false
        }
    }

    const reset = () => {
        loading.value = false
        statusMessage.value = ''
        result.value = null
        error.value = null
    }

    return {
        loading,
        statusMessage,
        result,
        error,
        processPaymentWith3DS,
        reset,
    }
}
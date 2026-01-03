// src/services/threeds.js

import api from './api'

class ThreeDSService {
    constructor() {
        this.webhookListeners = new Map()
    }

    async setupAuthentication(cardData) {
        const response = await api.post('/3ds/setup', {
            card_number: cardData.cardNumber,
            expiry_month: cardData.expiryMonth,
            expiry_year: cardData.expiryYear,
        })

        if (!response.success) {
            throw new Error(response.error || 'Setup failed')
        }

        return response.data
    }

    /**
     * Collect device data using hidden iframe
     */
    async collectDeviceData(deviceDataCollectionUrl, accessToken) {
        return new Promise((resolve) => {
            console.log('📱 Starting device data collection...')

            // Create hidden iframe
            const iframe = document.createElement('iframe')
            iframe.id = 'cardinal_collection_iframe'
            iframe.name = 'collectionIframe'
            iframe.width = '10'
            iframe.height = '10'
            iframe.style.display = 'none'
            document.body.appendChild(iframe)

            // Create form
            const form = document.createElement('form')
            form.id = 'cardinal_collection_form'
            form.method = 'POST'
            form.action = deviceDataCollectionUrl
            form.target = 'collectionIframe'

            const jwtInput = document.createElement('input')
            jwtInput.type = 'hidden'
            jwtInput.name = 'JWT'
            jwtInput.value = accessToken

            form.appendChild(jwtInput)
            document.body.appendChild(form)

            // Listen for postMessage from Cardinal
            const messageListener = (event) => {
                if (event.origin.includes('cardinalcommerce.com')) {
                    console.log('✅ Device data collection complete:', event.data)
                    cleanup()
                    resolve({ success: true })
                }
            }
            window.addEventListener('message', messageListener)

            // Timeout after 10 seconds
            const timeout = setTimeout(() => {
                console.log('⏱️ Device data collection timeout - proceeding')
                cleanup()
                resolve({ success: true, timeout: true })
            }, 10000)

            // Submit form
            form.submit()

            function cleanup() {
                clearTimeout(timeout)
                window.removeEventListener('message', messageListener)
                if (form.parentNode) form.parentNode.removeChild(form)
                if (iframe.parentNode) iframe.parentNode.removeChild(iframe)
            }
        })
    }

    async enrollAuthentication(enrollData) {
        const response = await api.post('/3ds/enroll', {
            reference_id: enrollData.referenceId,
            card_number: enrollData.cardNumber,
            expiry_month: enrollData.expiryMonth,
            expiry_year: enrollData.expiryYear,
            security_code: enrollData.securityCode,
            amount: enrollData.amount,
            currency: enrollData.currency,
            customer_info: enrollData.customerInfo,
            device_channel: 'browser',
        })

        if (!response.success) {
            throw new Error(response.error || 'Enrollment failed')
        }

        return response.data
    }

    /**
     * Show challenge iframe in modal
     */
    showChallengeIframe(stepUpUrl, accessToken, authTransactionId) {
        return new Promise((resolve, reject) => {
            console.log('🔐 Showing challenge iframe...')

            // Create modal overlay
            const overlay = document.createElement('div')
            overlay.id = 'threeds-modal-overlay'
            overlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10000;
            `

            // Create modal container
            const modal = document.createElement('div')
            modal.id = 'threeds-modal'
            modal.style.cssText = `
                background: white;
                border-radius: 12px;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
                width: 450px;
                max-width: 90%;
                max-height: 90vh;
                overflow: hidden;
                display: flex;
                flex-direction: column;
            `

            // Create header
            const header = document.createElement('div')
            header.style.cssText = `
                background: #4f46e5;
                color: white;
                padding: 20px;
                text-align: center;
            `
            header.innerHTML = `
                <h2 style="margin: 0; font-size: 18px; font-weight: 600;">🔒 Card Authentication</h2>
                <p style="margin: 8px 0 0 0; font-size: 13px; opacity: 0.9;">Please complete verification with your bank</p>
            `

            // Create iframe container
            const iframeContainer = document.createElement('div')
            iframeContainer.style.cssText = `
                padding: 20px;
                flex: 1;
                overflow: auto;
            `

            // Create iframe
            const iframe = document.createElement('iframe')
            iframe.id = 'step_up_iframe'
            iframe.name = 'stepUpIframe'
            iframe.style.cssText = `
                width: 100%;
                height: 500px;
                border: 1px solid #e5e7eb;
                border-radius: 8px;
            `

            iframeContainer.appendChild(iframe)

            // Create footer
            const footer = document.createElement('div')
            footer.style.cssText = `
                padding: 16px 20px;
                text-align: center;
                font-size: 12px;
                color: #6b7280;
                background: #f9fafb;
                border-top: 1px solid #e5e7eb;
            `
            footer.innerHTML = '<p style="margin: 0;">Secured by 3D Secure 2.0</p>'

            // Assemble modal
            modal.appendChild(header)
            modal.appendChild(iframeContainer)
            modal.appendChild(footer)
            overlay.appendChild(modal)
            document.body.appendChild(overlay)

            // Create hidden form to submit to iframe
            const form = document.createElement('form')
            form.id = 'step_up_form'
            form.method = 'POST'
            form.action = stepUpUrl
            form.target = 'stepUpIframe'
            form.style.display = 'none'

            const jwtInput = document.createElement('input')
            jwtInput.type = 'hidden'
            jwtInput.name = 'JWT'
            jwtInput.value = accessToken

            form.appendChild(jwtInput)
            document.body.appendChild(form)

            // Listen for postMessage from webhook response
            const messageListener = (event) => {
                console.log('📩 Received postMessage:', event.data)

                if (event.data && event.data.type === '3DS_COMPLETE') {
                    console.log('✅ 3DS Challenge complete via postMessage')

                    window.removeEventListener('message', messageListener)
                    cleanup()
                    resolve(event.data.result)
                }
            }

            window.addEventListener('message', messageListener)

            // Submit form to iframe
            console.log('📤 Submitting challenge form to iframe')
            form.submit()

            // Timeout after 10 minutes
            const timeout = setTimeout(() => {
                console.error('❌ Challenge timeout')
                window.removeEventListener('message', messageListener)
                cleanup()
                reject(new Error('Challenge timeout'))
            }, 10 * 60 * 1000)

            function cleanup() {
                clearTimeout(timeout)
                if (overlay.parentNode) overlay.parentNode.removeChild(overlay)
                if (form.parentNode) form.parentNode.removeChild(form)
            }
        })
    }

    async validateAuthentication(validateData) {
        const response = await api.post('/3ds/validate', {
            authentication_transaction_id: validateData.authTransactionId,
            card_number: validateData.cardNumber,
            expiry_month: validateData.expiryMonth,
            expiry_year: validateData.expiryYear,
            security_code: validateData.securityCode,
        })

        if (!response.success) {
            throw new Error(response.error || 'Validation failed')
        }

        return response.data
    }

    /**
     * Complete 3DS Flow
     */
    async complete3DSFlow(paymentData, onStatusUpdate) {
        try {
            // Step 1: Setup
            onStatusUpdate?.('Setting up authentication...')
            console.log('========== STEP 1: SETUP AUTHENTICATION ==========')

            const setupResult = await this.setupAuthentication({
                cardNumber: paymentData.cardNumber,
                expiryMonth: paymentData.expiryMonth,
                expiryYear: paymentData.expiryYear,
            })

            console.log('✅ Setup Result:', setupResult)

            // Step 2: Collect Device Data
            onStatusUpdate?.('Collecting device data...')
            console.log('========== STEP 2: DEVICE DATA COLLECTION ==========')

            await this.collectDeviceData(
                setupResult.device_data_collection_url,
                setupResult.access_token
            )

            console.log('✅ Device data collected')

            // Step 3: Enroll
            onStatusUpdate?.('Checking authentication requirements...')
            console.log('========== STEP 3: ENROLL AUTHENTICATION ==========')

            const enrollResult = await this.enrollAuthentication({
                referenceId: setupResult.reference_id,
                cardNumber: paymentData.cardNumber,
                expiryMonth: paymentData.expiryMonth,
                expiryYear: paymentData.expiryYear,
                securityCode: paymentData.securityCode,
                amount: paymentData.amount,
                currency: paymentData.currency,
                customerInfo: paymentData.customerInfo,
            })

            console.log('✅ Enroll Result:', enrollResult)

            const authTransactionId = enrollResult.authentication_transaction_id

            // Step 4: Handle Challenge or Frictionless
            if (enrollResult.challenge_required) {
                console.log('========== STEP 4: CHALLENGE FLOW ==========')
                onStatusUpdate?.('Please complete authentication...')

                // Show challenge iframe and wait for completion
                const authResult = await this.showChallengeIframe(
                    enrollResult.step_up_url,
                    enrollResult.access_token,
                    authTransactionId
                )

                console.log('✅ Challenge Authentication Result:', authResult)
                return authResult

            } else {
                console.log('========== STEP 4: FRICTIONLESS FLOW ==========')
                onStatusUpdate?.('Processing authentication...')

                // Wait for frictionless auth
                await this.sleep(10000)

                // Validate authentication
                const authResult = await this.validateAuthentication({
                    authTransactionId,
                    cardNumber: paymentData.cardNumber,
                    expiryMonth: paymentData.expiryMonth,
                    expiryYear: paymentData.expiryYear,
                    securityCode: paymentData.securityCode,
                })

                console.log('✅ Frictionless Authentication Result:', authResult)
                return authResult
            }

        } catch (error) {
            console.error('❌ 3DS Flow Error:', error)
            throw error
        }
    }

    async processPayment(paymentData, threeDSData) {
        console.log('========== STEP 5: PROCESS PAYMENT ==========')

        const response = await api.post('/payments', {
            sub_merchant_id: paymentData.subMerchantId,
            sub_merchant_name: paymentData.subMerchantName,
            card_number: paymentData.cardNumber,
            expiry_month: paymentData.expiryMonth,
            expiry_year: paymentData.expiryYear,
            security_code: paymentData.securityCode,
            amount: paymentData.amount,
            currency: paymentData.currency,
            customer_info: paymentData.customerInfo,
            three_ds_data: threeDSData,
        })

        if (!response.success) {
            throw new Error(response.error || 'Payment failed')
        }

        console.log('✅ Payment Result:', response.data)
        return response.data
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms))
    }
}

export default new ThreeDSService()
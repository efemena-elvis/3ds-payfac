<template>
  <div id="app">
    <header class="app-header">
      <h1>🔒 CyberSource 3D Secure Payment</h1>
      <p>Secure Payment Processing with 3DS 2.0</p>
    </header>
    
    <main class="app-main">
      <PaymentForm />
    </main>

    <footer class="app-footer">
      <p>Test Cards:</p>
      <ul>
        <li><strong>Frictionless:</strong> 4111111111111111</li>
        <li><strong>Challenge:</strong> 5399836673688409</li>
      </ul>
    </footer>
  </div>
</template>

<script setup>
import PaymentForm from './components/PaymentForm.vue'
</script>

<style>
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
    'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
    sans-serif;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
}

#app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-header {
  background: rgba(255, 255, 255, 0.95);
  color: #4f46e5;
  padding: 30px 20px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.app-header h1 {
  font-size: 32px;
  margin-bottom: 10px;
}

.app-header p {
  color: #6b7280;
  font-size: 16px;
}

.app-main {
  flex: 1;
  padding: 40px 20px;
  max-width: 900px;
  width: 100%;
  margin: 0 auto;
}

.app-footer {
  background: rgba(255, 255, 255, 0.95);
  padding: 20px;
  text-align: center;
  color: #6b7280;
  font-size: 14px;
}

.app-footer ul {
  list-style: none;
  margin-top: 10px;
}

.app-footer li {
  margin: 5px 0;
}
</style>
import request from './request'

/** 套餐列表 */
export function getProducts(params) {
  return request.get('/pay/products', { params })
}

/** 下单 */
export function createOrder(data) {
  return request.post('/pay/order', data)
}

/** 模拟支付 */
export function mockPay(orderNo) {
  return request.post(`/pay/order/${orderNo}/pay`)
}

/** 我的订单 */
export function getMyOrders(params) {
  return request.get('/pay/order/my', { params })
}

/** 我的会员权益 */
export function getMyPrivilege() {
  return request.get('/pay/privilege/my')
}

import 'server-only'
import { Environment, Paddle } from '@paddle/paddle-node-sdk'
import { env } from './env'

export const paddle = () =>
  new Paddle(env.paddleApiKey!, { environment: env.paddleEnv === 'production' ? Environment.production : Environment.sandbox })

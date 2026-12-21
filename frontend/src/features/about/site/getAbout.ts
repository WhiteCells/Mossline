import { ApiError, apiGet } from '../../../shared/api/site/client.ts'
import { isRecord } from '../../../shared/api/site/record.ts'
import { parseAbout, type About } from './parseAbout.ts'

/** 公开接口用资源不存在表示没有已发布的关于页。 */
export async function getAbout(signal?: AbortSignal): Promise<About | null> {
  let data: unknown
  try {
    data = await apiGet('/api/about', { signal })
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 404 &&
      isRecord(error.payload) &&
      error.payload.error_code === 'NOT_FOUND'
    ) {
      return null
    }
    throw error
  }
  return parseAbout(data)
}

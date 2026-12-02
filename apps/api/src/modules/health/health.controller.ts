import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DataStoreService } from '../../common/datastore.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly store: DataStoreService) {}

  @Get('live')
  live() {
    return { status: 'ok', service: 'tanah-batak-api', timestamp: new Date().toISOString() };
  }

  @Get('ready')
  async ready() {
    const pool = this.store.getPool();
    if (pool) {
      const { rows } = await pool.query<{
        postgis_version: string;
        content_items_count: number;
        search_documents_count: number;
      }>(`
        SELECT
          PostGIS_Version() AS postgis_version,
          (SELECT count(*)::int FROM content_items) AS content_items_count,
          (SELECT count(*)::int FROM search_documents) AS search_documents_count
      `);
      const stats = rows[0];
      return {
        status: 'ready',
        postgresConfigured: true,
        postgresConnected: true,
        postgisVersion: stats?.postgis_version ?? null,
        dbContentItems: stats?.content_items_count ?? 0,
        searchDocumentsCount: stats?.search_documents_count ?? 0,
        seededEntities: this.store.contents.size,
        timestamp: new Date().toISOString(),
      };
    }

    return {
      status: 'ready',
      postgresConfigured: false,
      postgresConnected: false,
      seededEntities: this.store.contents.size,
      timestamp: new Date().toISOString(),
    };
  }
}

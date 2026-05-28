import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { OperationLogService } from '../../modules/logs/operation-log.service';

@Injectable()
export class OperationLogInterceptor implements NestInterceptor {
  constructor(private operationLogService: OperationLogService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, ip, body, user } = request;

    return next.handle().pipe(
      tap(() => {
        if (method !== 'GET') {
          const action = this.getAction(method);
          const module = this.getModule(url);
          const detail = JSON.stringify({ method, url, body });

          this.operationLogService.log({
            userId: user?.id,
            action,
            module,
            detail,
            ip: ip || request.ip,
          });
        }
      }),
    );
  }

  private getAction(method: string): string {
    const actions = {
      POST: 'create',
      PUT: 'update',
      DELETE: 'delete',
    };
    return actions[method] || 'unknown';
  }

  private getModule(url: string): string {
    const parts = url.split('/').filter(Boolean);
    return parts[1] || 'unknown';
  }
}

// Hook de Node para scripts de desarrollo: @material/material-color-utilities 0.4
// importa algunos módulos sin la extensión ".js", que Node ESM no resuelve.
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (err) {
      if (err.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.') && !specifier.endsWith('.js')) {
        return next(specifier + '.js', context);
      }
      throw err;
    }
  },
});

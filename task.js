import {HeadlessEntryPointRegistry} from '@amazon-devices/headless-task-manager';
import {receberSemTela} from './src/app/notificacoes';

// O id é o do [[components.task]] no manifest.toml.
HeadlessEntryPointRegistry.registerHeadlessEntryPoint(
  'br.com.skymais.amazon-device-messaging-receiver::doTask',
  () => receberSemTela,
);

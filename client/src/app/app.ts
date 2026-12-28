import { Component } from '@angular/core';
import { StartPage } from './start/start-page';

@Component({
  selector: 'app-root',
  imports: [StartPage],
  template: '<app-start-page />',
})
export class App {}

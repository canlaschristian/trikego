import { httpResource } from '@angular/common/http';
import { Component } from '@angular/core';

interface About {
  name: string;
  version: string;
}

@Component({
  selector: 'app-start-page',
  templateUrl: './start-page.html',
})
export class StartPage {
  protected readonly about = httpResource<About>(() => '/api/about');
}

import { Routes } from '@angular/router';
import { BookPage } from './book/book-page';
import { StartPage } from './start/start-page';

/** Which address shows which page. An address that belongs to no page shows the start page. */
export const routes: Routes = [
  { path: 'book', component: BookPage },
  { path: '**', component: StartPage },
];

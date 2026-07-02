import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DataService } from '../../data.service';
import { dataServiceStub } from '../../testing/data-service.stub';

import { Avisos } from './avisos';

describe('Avisos', () => {
  let component: Avisos;
  let fixture: ComponentFixture<Avisos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Avisos],
      providers: [provideRouter([]), { provide: DataService, useValue: dataServiceStub }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Avisos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

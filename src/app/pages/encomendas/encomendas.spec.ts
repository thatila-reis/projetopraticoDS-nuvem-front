import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DataService } from '../../data.service';
import { dataServiceStub } from '../../testing/data-service.stub';

import { Encomendas } from './encomendas';

describe('Encomendas', () => {
  let component: Encomendas;
  let fixture: ComponentFixture<Encomendas>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Encomendas],
      providers: [provideRouter([]), { provide: DataService, useValue: dataServiceStub }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Encomendas);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

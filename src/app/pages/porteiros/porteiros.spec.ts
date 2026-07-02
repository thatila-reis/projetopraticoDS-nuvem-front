import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DataService } from '../../data.service';
import { dataServiceStub } from '../../testing/data-service.stub';

import { Porteiros } from './porteiros';

describe('Porteiros', () => {
  let component: Porteiros;
  let fixture: ComponentFixture<Porteiros>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Porteiros],
      providers: [provideRouter([]), { provide: DataService, useValue: dataServiceStub }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Porteiros);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

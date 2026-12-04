using Base.Enums;
using Base.Services;
using BaseApi.Attributes;
using BaseApi.Controllers;
using BaseWeb.Services;
using Microsoft.AspNetCore.Mvc;

namespace DemoAdm.Controllers
{
    [XgLogin]
    public abstract class MyCrudCtrl : BaseCtrl
    {

        public abstract BaseEditSvc EditSvc();

        [XgProgAuth(CrudEnum.Create)]
        [HttpPost]
        public async Task<JsonResult> Create(string json)
        {
            return Json(await EditSvc().CreateA(_Str.ToJson(json)!));
        }

        [XgProgAuth(CrudEnum.Update)]
        [HttpPost]
        public async Task<JsonResult> Update(string key, string json)
        {
            return Json(await EditSvc().UpdateA(key, _Str.ToJson(json)!));
        }

        [XgProgAuth(CrudEnum.Delete)]
        [HttpPost]
        public async Task<JsonResult> Delete(string key)
        {
            return Json(await EditSvc().DeleteA(key));
        }

        [XgProgAuth(CrudEnum.Update)]
        [HttpPost]
        public async Task<ContentResult> GetUpdJson(string key)
        {
            return JsonToCnt(await EditSvc().GetUpdJsonA(key));
        }

        [XgProgAuth(CrudEnum.View)]
        [HttpPost]
        public async Task<ContentResult> GetViewJson(string key)
        {
            return JsonToCnt(await EditSvc().GetViewJsonA(key));
        }

    }//class
}
